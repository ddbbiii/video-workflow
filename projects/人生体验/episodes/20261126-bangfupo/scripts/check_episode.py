from pathlib import Path
import argparse
import json
import re
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageOps

from render_episode import EPISODE, ROOT, FPS, VIDEO, SRT, load_shots, write_json, load_module, SPLIT_TOOL


def contact_sheet(ids):
    files = [(row, EPISODE / "image/final" / f"{row['id']}.png")
             for row in load_shots() if not ids or row["id"] in ids]
    files = [(row, path) for row, path in files if path.exists()]
    if not files:
        raise ValueError("暂无可检查的静帧")
    cols, width, height = 4, 360, 230
    rows = (len(files) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * width, rows * height), "#202224")
    draw = ImageDraw.Draw(canvas)
    for i, (row, path) in enumerate(files):
        x, y = i % cols * width, i // cols * height
        with Image.open(path) as img:
            thumb = ImageOps.fit(img.convert("RGB"), (width, height - 27), method=Image.Resampling.LANCZOS)
            canvas.paste(thumb, (x, y))
        draw.text((x + 9, y + height - 22), row["id"] + "  " + row["scene_id"], fill="#ffffff")
    folder = EPISODE / "qa"
    folder.mkdir(exist_ok=True)
    output = folder / ("stills-" + "-".join(ids) + ".jpg" if ids else "stills.jpg")
    canvas.save(output, quality=90)
    print(output)


def check_delivery():
    qa = EPISODE / "qa"
    timing = json.loads((qa / "timing.json").read_text())
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(VIDEO),
    ]))
    (stream,) = probe["streams"]
    assert (stream["codec_type"], stream["codec_name"], stream["pix_fmt"]) == ("video", "h264", "yuv420p")
    assert (stream["width"], stream["height"], stream["avg_frame_rate"]) == (1920, 1080, "30/1")
    assert int(stream["nb_frames"]) == timing["frames"]
    assert abs(float(probe["format"]["duration"]) - timing["duration_s"]) <= 1 / FPS
    write_json(qa / "ffprobe.json", probe)

    subs = load_module("subtitles", SPLIT_TOOL)
    cues = subs.read_srt(SRT)
    assert len(cues) == timing["subtitle_count"]
    assert cues[0]["start"] == 0 and abs(cues[-1]["end"] - timing["duration_s"]) <= .001
    assert subs.normalize("".join(c["text"] for c in cues)) == subs.normalize("".join(s["cue"] for s in load_shots()))
    assert max(subs.visible_len(c["text"]) for c in cues) <= 20
    subprocess.run([
        sys.executable, str(ROOT / "shared/workflows/body-only/check_delivery.py"),
        "--video", str(VIDEO), "--srt", str(SRT), "--json", str(qa / "delivery.json"),
    ], check=True)

    frames = []
    with tempfile.TemporaryDirectory(prefix="bangfupo-qa-") as folder:
        stats = Path(folder) / "signalstats.txt"
        with (qa / "decode.log").open("w") as log:
            subprocess.run([
                "ffmpeg", "-v", "warning", "-xerror", "-i", str(VIDEO), "-map", "0:v:0",
                "-vf", f"signalstats,metadata=print:file={stats}", "-an", "-f", "null", "-",
            ], stdout=log, stderr=log, check=True)
        contents = stats.read_text()
        for entry in re.finditer(r"frame:(\d+)\s+pts:\S+\s+pts_time:([\d.]+)\n(.*?)(?=frame:|\Z)", contents, re.S):
            values = dict(re.findall(r"lavfi.signalstats.([A-Z]+)=([\d.]+)", entry[3]))
            frames.append((float(entry[2]), float(values["YMIN"]), float(values["YMAX"]), float(values["YAVG"])))
    assert len(frames) == timing["frames"]

    def runs(predicate):
        start, intervals = None, []
        for index, frame in enumerate([*frames, None]):
            if frame is not None and predicate(frame):
                if start is None:
                    start = index
            elif start is not None:
                if index - start >= FPS:
                    intervals.append([start, index])
                start = None
        return intervals

    black = runs(lambda f: f[2] < 40 and f[3] < 25)
    white = runs(lambda f: f[1] > 230 and f[3] > 240)
    drift = max(abs(frame[0] - index / FPS) for index, frame in enumerate(frames))
    passed = not black and not white and drift < .00065
    write_json(qa / "pixel-scan.json", dict(decoded_frames=len(frames), expected_frames=timing["frames"],
               black_intervals=black, white_intervals=white, max_pts_error_s=drift, passed=passed))
    assert passed
    print("正文全片解码、黑白屏、帧序、字幕时间与原文一致性检查通过", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("sheet", "final"))
    parser.add_argument("ids", nargs="*")
    args = parser.parse_args()
    if args.mode == "sheet":
        contact_sheet(args.ids)
    else:
        check_delivery()
