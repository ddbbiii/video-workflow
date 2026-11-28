#!/usr/bin/env python3
"""Assemble Jianying text-reading clips into one timeline-length WAV."""
# /// script
# requires-python = ">=3.10"
# dependencies = ["cryptography"]
# ///
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ALIGN_TOOLS = Path.home() / ".codex/skills/jianying-draft-align/scripts"
sys.path.insert(0, str(ALIGN_TOOLS))
from draft_codec import _decrypt_b64

EPISODE = Path(__file__).resolve().parents[1]
STORE = Path.home() / "Movies/JianyingPro/User Data/Projects/com.lveditor.draft"
DRAFT_NAME = "11月27日"


def main() -> int:
    draft_root = STORE / DRAFT_NAME
    project = json.loads((draft_root / "Timelines/project.json").read_bytes())
    timeline_id = project["main_timeline_id"]
    draft = _decrypt_b64(
        (draft_root / "Timelines" / timeline_id / "draft_info.json").read_bytes()
    )
    materials = {item["id"]: item for item in draft["materials"]["audios"]}
    audio_track = next(track for track in draft["tracks"] if track["type"] == "audio")
    segments = sorted(
        audio_track["segments"],
        key=lambda item: item["target_timerange"].get("start", 0),
    )
    if len(segments) != 140:
        raise ValueError(f"Expected 140 Jianying voice clips, found {len(segments)}")

    sources = []
    target_end = 0
    speed_values = set()
    previous_end = 0
    for segment in segments:
        target = segment["target_timerange"]
        source = segment["source_timerange"]
        start = target.get("start", 0)
        end = start + target["duration"]
        if start != previous_end:
            raise ValueError("Voice clips do not form a continuous timeline")
        previous_end = end
        target_end = end
        speed = segment.get("speed", 1)
        speed_values.add(round(float(speed), 6))
        material = materials[segment["material_id"]]
        media_path = Path(material["path"])
        if not media_path.is_absolute():
            media_path = draft_root / "textReading" / media_path.name
        if not media_path.is_file():
            raise FileNotFoundError(media_path.name)
        sources.append((media_path.resolve(), source.get("start", 0), source["duration"], start, end, speed))

    target_duration = target_end / 1_000_000
    output = EPISODE / "audio/narration_master.wav"
    report_path = EPISODE / "qa/voice_master.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    report_path.parent.mkdir(parents=True, exist_ok=True)

    sample_rate = 24000

    def samples(micros):
        return round(micros * sample_rate / 1_000_000)

    def render(source):
        path, source_start, source_duration, start, end, speed = source
        size = samples(end) - samples(start)
        pcm = subprocess.check_output([
            "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error",
            "-ss", f"{source_start / 1_000_000:.6f}", "-i", str(path),
            "-af", f"atrim=duration={source_duration / 1_000_000:.6f},"
                   f"atempo={speed:.6f},apad=whole_len={size},atrim=end_sample={size}",
            "-ar", str(sample_rate), "-ac", "1", "-c:a", "pcm_s16le", "-f", "s16le", "-",
        ])
        if len(pcm) != 2 * size:
            raise ValueError(f"Unexpected PCM length for {path.name}")
        return pcm

    with tempfile.TemporaryDirectory(prefix="guiqi-voice-", dir=output.parent) as temp_dir:
        temporary = Path(temp_dir) / output.name
        with wave.open(str(temporary), "wb") as wav, ThreadPoolExecutor(max_workers=6) as pool:
            wav.setparams((1, 2, sample_rate, 0, "NONE", "not compressed"))
            for pcm in pool.map(render, sources):
                wav.writeframesraw(pcm)
        temporary.replace(output)

    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "a:0", "-show_streams",
        "-show_format", "-of", "json", str(output),
    ]))
    duration = float(probe["format"]["duration"])
    if not probe["streams"] or abs(duration - target_duration) > 0.02:
        raise ValueError(f"Voice master duration mismatch: {duration:.3f} vs {target_duration:.3f}")

    report = {
        "source_draft": DRAFT_NAME,
        "source_segments": len(sources),
        "source_speed_range": [min(speed_values), max(speed_values)],
        "target_duration_seconds": round(target_duration, 6),
        "output_duration_seconds": round(duration, 6),
        "sample_rate": int(probe["streams"][0]["sample_rate"]),
        "channels": int(probe["streams"][0]["channels"]),
        "codec": probe["streams"][0]["codec_name"],
        "file": str(output),
        "passed": True,
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
