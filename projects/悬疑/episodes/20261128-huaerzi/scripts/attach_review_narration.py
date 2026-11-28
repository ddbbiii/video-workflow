"""Attach matching original Jianying voice clips to the key-shot review."""
# /// script
# requires-python = ">=3.10"
# dependencies = ["cryptography"]
# ///
import argparse
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[5]
sys.path.insert(0, str(Path.home() / ".codex/skills/jianying-draft-align/scripts"))
from draft_codec import _decrypt_b64

RATE = 24000
SHOTS = [(24.433, 38.133), (54.8, 65.633), (72.133, 82.433), (113.967, 132.9)]
PARTS = ["workflow-migration-pilot", "cross", "relocate", "chase-a", "chase-b", "chase-c"]
COUNTS = [329, 260, 248, 200, 200, 55]


def samples(microseconds):
    return round(microseconds * RATE / 1_000_000)


def decode_segment(root, materials, segment):
    target = segment["target_timerange"]
    source = segment["source_timerange"]
    start = target.get("start", 0)
    end = start + target["duration"]
    material = materials[segment["material_id"]]
    path = root / "textReading" / Path(material["path"]).name
    length = samples(end) - samples(start)
    pcm = subprocess.check_output([
        "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error",
        "-ss", f'{source.get("start", 0) / 1_000_000:.6f}', "-i", str(path),
        "-af", f'atrim=duration={source["duration"] / 1_000_000:.6f},'
               f'atempo={segment.get("speed", 1):.9f},aresample={RATE},'
               f'apad=whole_len={length},atrim=end_sample={length}',
        "-ac", "1", "-c:a", "pcm_s16le", "-f", "s16le", "-",
    ])
    if len(pcm) != length * 2:
        raise ValueError(f"Unexpected audio length for {path.name}")
    return start, end, pcm


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--draft", required=True, type=Path)
    parser.add_argument("--review-dir", required=True, type=Path)
    args = parser.parse_args()
    project = json.loads((args.draft / "Timelines/project.json").read_bytes())
    timeline = args.draft / "Timelines" / project["main_timeline_id"] / "draft_info.json"
    draft = _decrypt_b64(timeline.read_bytes())
    materials = {item["id"]: item for item in draft["materials"]["audios"]}
    segments = next(track["segments"] for track in draft["tracks"] if track["type"] == "audio")
    pcm_parts = []
    for start, end in SHOTS:
        clips = [s for s in segments if s["target_timerange"].get("start", 0) < end * 1_000_000
                 and s["target_timerange"].get("start", 0) + s["target_timerange"]["duration"] > start * 1_000_000]
        decoded = [decode_segment(args.draft, materials, segment) for segment in clips]
        window_start = samples(round(start * 1_000_000))
        window_end = samples(round(end * 1_000_000))
        window = bytearray((window_end - window_start) * 2)
        for clip_start, clip_end, pcm in decoded:
            clip_start_sample, clip_end_sample = samples(clip_start), samples(clip_end)
            left, right = max(window_start, clip_start_sample), min(window_end, clip_end_sample)
            window[(left - window_start) * 2:(right - window_start) * 2] = pcm[
                (left - clip_start_sample) * 2:(right - clip_start_sample) * 2]
        pcm_parts.append(window)

    with tempfile.TemporaryDirectory(prefix="huaerzi-key-review-") as directory:
        directory = Path(directory)
        audio_path = directory / "narration.wav"
        with wave.open(str(audio_path), "wb") as audio:
            audio.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            for pcm, count in zip(pcm_parts, [329, 260, 248, 455]):
                wanted = count * RATE // 24 * 2
                audio.writeframes(pcm[:wanted].ljust(wanted, b"\0"))
        listing = directory / "parts.txt"
        corrected_parts = []
        for index, (name, count) in enumerate(zip(PARTS, COUNTS)):
            corrected = directory / f"part-{index:02d}.mp4"
            subprocess.run([
                "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
                "-i", str(args.review_dir / f"huaerzi-keys-{name}.mp4" if name != "workflow-migration-pilot" else args.review_dir / "huaerzi-keys-workflow-migration-pilot.mp4"),
                "-frames:v", str(count), "-an", "-c:v", "libx264", "-preset", "fast",
                "-crf", "18", "-pix_fmt", "yuv420p", str(corrected),
            ], check=True)
            corrected_parts.append(corrected)
        listing.write_text("".join(f"file '{part}'\n" for part in corrected_parts))
        silent = directory / "silent.mp4"
        subprocess.run([
            "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "concat", "-safe", "0", "-i", str(listing),
            "-frames:v", "1292", "-an", "-c:v", "libx264", "-preset", "fast",
            "-crf", "18", "-pix_fmt", "yuv420p", str(silent),
        ], check=True)
        output = args.review_dir / "华尔兹-正文关键镜头审看.mp4"
        subprocess.run([
            "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(silent), "-i", str(audio_path), "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(output),
        ], check=True)


if __name__ == "__main__":
    main()
