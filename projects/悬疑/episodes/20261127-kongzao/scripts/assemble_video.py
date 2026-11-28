#!/usr/bin/env python3
"""Assemble the generated stills into the silent body video."""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from fractions import Fraction
from pathlib import Path

from PIL import Image, ImageOps

EP = Path(__file__).resolve().parents[1]
PLAN = json.loads((EP / "storyboard/SHOT_PLAN.json").read_text(encoding="utf-8"))
FINAL = EP / "video/final/悬疑_空灶_正文_v1.mp4"
QA = EP / "qa"


def run(*args):
    return subprocess.run([str(x) for x in args], check=True, capture_output=True, text=True)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def encode_still(work: Path, row: dict) -> Path:
    source = EP / "image/final" / f"{row['id']}.png"
    still = work / f"{row['id']}.png"
    clip = work / f"{row['id']}.mp4"
    with Image.open(source) as image:
        ImageOps.fit(image.convert("RGB"), (1920, 1080), method=Image.Resampling.LANCZOS).save(still)
    run("ffmpeg", "-v", "error", "-xerror", "-loop", "1", "-framerate", "24", "-i", still,
        "-map", "0:v:0", "-an", "-frames:v", row["frames"], "-c:v", "libx264",
        "-x264-params", "keyint=240:min-keyint=240:scenecut=0", "-preset", "fast",
        "-tune", "stillimage", "-crf", "17", "-pix_fmt", "yuv420p",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        "-video_track_timescale", "24000", clip)
    return clip


def scan(video: Path) -> dict:
    metadata = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", video).stdout)
    streams = metadata["streams"]
    assert len(streams) == 1 and streams[0]["codec_type"] == "video"
    stream = streams[0]
    assert (stream["width"], stream["height"], stream["codec_name"], stream["pix_fmt"]) == (1920, 1080, "h264", "yuv420p")
    assert Fraction(stream["avg_frame_rate"]) == 24
    assert int(stream["nb_frames"]) == PLAN["frames"]
    assert abs(float(metadata["format"]["duration"]) - PLAN["duration"]) <= 1 / 24
    decoded = json.loads(run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_frames",
                             "-show_entries", "frame=best_effort_timestamp", "-of", "json", video).stdout)["frames"]
    step = Fraction(1, 24) / Fraction(stream["time_base"])
    pts = [int(frame["best_effort_timestamp"]) for frame in decoded]
    assert len(pts) == PLAN["frames"] and max(abs(pts[i] - i * step) for i in range(len(pts))) == 0
    black = run("ffmpeg", "-hide_banner", "-v", "info", "-xerror", "-i", video,
                "-vf", "blackdetect=d=0.95:pix_th=0.10:pic_th=0.98", "-an", "-f", "null", "-").stderr
    white = run("ffmpeg", "-hide_banner", "-v", "info", "-xerror", "-i", video,
                "-vf", "negate,blackdetect=d=0.95:pix_th=0.10:pic_th=0.98", "-an", "-f", "null", "-").stderr
    intervals = {
        "black": re.findall(r"black_start:(\S+) black_end:(\S+) black_duration:(\S+)", black),
        "white": re.findall(r"black_start:(\S+) black_end:(\S+) black_duration:(\S+)", white),
    }
    assert not any(intervals.values()), intervals
    report = {"pass_check": True, "frames": len(pts), "fps": 24, "duration": PLAN["duration"],
              "decoded_pts": len(pts), "cfr_max_error_ticks": 0, "full_frame_black_white_intervals": intervals,
              "video_sha256": sha(video)}
    (QA / "pixel_scan.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (QA / "video.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report


def main() -> None:
    rows = PLAN["shots"]
    assert all((EP / "image/final" / f"{row['id']}.png").is_file() for row in rows)
    assert all(row["start_frame"] == sum(previous["frames"] for previous in rows[:index]) for index, row in enumerate(rows))
    assert shutil.disk_usage(EP).free >= 2 * 1024 ** 3
    FINAL.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="kongzao-video-", dir=FINAL.parent) as temp:
        work = Path(temp)
        clips = [encode_still(work, row) for row in rows]
        concat = work / "concat.txt"
        concat.write_text("ffconcat version 1.0\n" + "".join(f"file '{clip.name}'\n" for clip in clips), encoding="utf-8")
        joined = work / "joined.mp4"
        run("ffmpeg", "-v", "error", "-xerror", "-f", "concat", "-safe", "0", "-i", concat,
            "-map", "0:v:0", "-c", "copy", "-an", "-frames:v", PLAN["frames"],
            "-video_track_timescale", "24000", "-movflags", "+faststart", joined)
        scan(joined)
        shutil.copy2(joined, FINAL)
    manifest = {"video": str(FINAL.relative_to(EP)), "frames": PLAN["frames"], "fps": 24,
                "duration": PLAN["duration"], "audio": False, "shots": [
                    {"id": row["id"], "source": f"image/final/{row['id']}.png", "start_frame": row["start_frame"],
                     "frames": row["frames"], "fact": row["fact"], "sha256": sha(EP / "image/final" / f"{row['id']}.png")}
                    for row in rows]}
    (EP / "logs/render-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(FINAL)


if __name__ == "__main__":
    main()
