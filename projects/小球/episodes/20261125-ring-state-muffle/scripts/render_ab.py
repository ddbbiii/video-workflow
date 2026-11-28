#!/usr/bin/env python3
"""Render a five-way vocal-effect comparison from one shared excerpt."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VIDEO = ROOT / "video/500环全部突破_DJ人声版.mp4"
SFX = ROOT / "audio/sfx-events.wav"
TRACKS = [
    ("A - DRY", ROOT / "audio/music-full-dry.wav"),
    ("B - MUFFLE", ROOT / "audio/music-full-state-muffled.wav"),
    ("C - REVERB", ROOT / "audio/music-full-state-reverb.wav"),
    ("D - MUFFLE + REVERB", ROOT / "audio/music-full-state-muffle-reverb.wav"),
    ("E - SHORT ECHO", ROOT / "audio/music-full-state-echo.wav"),
    ("F - RADIO BANDPASS", ROOT / "audio/music-full-state-radio.wav"),
]


def run(args: list[str]) -> None:
    subprocess.run(args, check=True)


def render_comparison(path: Path, start: float, duration: float) -> None:
    graph = []
    concat = []
    args = ["ffmpeg", "-v", "error", "-y", "-i", str(VIDEO), "-i", str(SFX)]
    for _, track in TRACKS:
        args.extend(["-i", str(track)])
    for index, (label, _) in enumerate(TRACKS):
        music_input = index + 2
        graph.extend([
            f"[0:v]trim=start={start}:duration={duration},setpts=PTS-STARTPTS,scale=540:960,fps=30,"
            f"drawtext=fontfile='/System/Library/Fonts/Supplemental/Arial.ttf':text='{label}':fontcolor=white:"
            f"fontsize=25:box=1:boxcolor=black@0.58:boxborderw=12:x=28:y=32[v{index}]",
            f"[1:a]atrim=start={start}:duration={duration},asetpts=PTS-STARTPTS[sfx{index}]",
            f"[{music_input}:a]atrim=start={start}:duration={duration},asetpts=PTS-STARTPTS[music{index}]",
            f"[sfx{index}][music{index}]amix=inputs=2:duration=first:normalize=0,"
            f"alimiter=limit=0.82:attack=5:release=80:latency=1:level=0[a{index}]",
        ])
        concat.extend([f"[v{index}]", f"[a{index}]"])
    graph.append("".join(concat) + f"concat=n={len(TRACKS)}:v=1:a=1[v][a]")
    args.extend([
        "-filter_complex", ";".join(graph), "-map", "[v]", "-map", "[a]",
        "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(path),
    ])
    run(args)


def probe(path: Path) -> dict:
    data = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)],
                                     capture_output=True, text=True, check=True).stdout)
    decoded = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "null", "-"], capture_output=True, text=True)
    if decoded.returncode:
        raise RuntimeError(f"Full decode failed for {path}: {decoded.stderr}")
    audio_stats = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"],
                                 capture_output=True, text=True, check=True).stderr
    integrated = re.findall(r"\bI:\s+(-?[\d.]+) LUFS", audio_stats)
    lra = re.findall(r"\bLRA:\s+([\d.]+) LU", audio_stats)
    peak = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", audio_stats)
    if not (integrated and lra and peak):
        raise RuntimeError(f"Could not read encoded audio loudness for {path}")
    return {
        "streams": data["streams"],
        "duration_seconds": float(data["format"]["duration"]),
        "full_decode_passed": True,
        "audio_loudness": {"integrated_lufs": float(integrated[-1]), "lra_lu": float(lra[-1]), "true_peak_dbfs": float(peak[-1])},
    }


def compare_segments(path: Path, frames: int) -> dict:
    comparisons = []
    for index in range(1, len(TRACKS)):
        graph = (
            f"[0:v]split=2[x][y];[x]trim=start_frame=0:end_frame={frames},crop=540:860:0:100,setpts=PTS-STARTPTS[a];"
            f"[y]trim=start_frame={index * frames}:end_frame={(index + 1) * frames},crop=540:860:0:100,setpts=PTS-STARTPTS[b];[a][b]psnr"
        )
        result = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-filter_complex", graph, "-f", "null", "-"],
                                capture_output=True, text=True, check=True)
        match = re.search(r"PSNR y:([\d.]+) u:([\d.]+) v:([\d.]+) average:([\d.]+) min:([\d.]+)", result.stderr)
        if not match:
            raise RuntimeError(f"Could not compare A/B visual segment {index}")
        comparisons.append({"variant": TRACKS[index][0], "average_psnr_db": float(match.group(4)),
                            "minimum_psnr_db": float(match.group(5))})
    return {"frames_per_variant": frames, "cropped_header_px": 100, "visual_comparisons_to_first": comparisons}


def main() -> None:
    trace = json.loads((ROOT / "simulation/trace.json").read_text())
    full_video = probe(VIDEO)
    video_stream = next(stream for stream in full_video["streams"] if stream["codec_type"] == "video")
    if (video_stream["codec_name"] != "h264" or video_stream["width"] != 1080 or video_stream["height"] != 1920 or
            video_stream["r_frame_rate"] != "60/1" or int(video_stream["nb_frames"]) != trace["output"]["frames"]):
        raise RuntimeError(f"Complete video output does not match trace settings: {video_stream}")
    if full_video["audio_loudness"]["true_peak_dbfs"] > -1.0:
        raise RuntimeError(f"Complete video true peak exceeds -1 dBFS: {full_video['audio_loudness']}")
    if full_video["duration_seconds"] + 0.02 < trace["result"]["completeTime"]:
        raise RuntimeError("Video ended before the final ring was breached.")
    passes = [event for event in trace["events"] if event["type"] == "pass"]
    best_index = max(range(len(passes) - 1), key=lambda i: passes[i + 1]["time"] - passes[i]["time"])
    chosen = passes[best_index]
    gap = passes[best_index + 1]["time"] - chosen["time"]
    start = max(0.0, chosen["time"] - 1.5)
    duration = min(8.0, trace["output"]["duration"] - start)
    output = ROOT / "video/DJ人声效果横向对照_500环.mp4"
    render_comparison(output, start, duration)
    ab_media = probe(output)
    if ab_media["audio_loudness"]["true_peak_dbfs"] > -1.0:
        raise RuntimeError(f"A/B reference true peak exceeds -1 dBFS: {ab_media['audio_loudness']}")
    report = {
        "ring_count": trace["config"]["total"],
        "all_rings_breached_at_seconds": trace["result"]["completeTime"],
        "video_ends_after_breakthrough_seconds": full_video["duration_seconds"] - trace["result"]["completeTime"],
        "full_video": full_video,
        "selected_pass_id": chosen["id"],
        "selected_pass_time_seconds": chosen["time"],
        "next_pass_gap_seconds": gap,
        "clip_start_seconds": start,
        "clip_duration_seconds": duration,
        "variant_order": [label for label, _ in TRACKS],
        "seconds_per_variant": duration,
        "same_sfx_and_visual_excerpt": True,
        "comparison_media": ab_media,
        "same_visual_check": compare_segments(output, round(duration * 30)),
    }
    (ROOT / "qa/effects-comparison.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
