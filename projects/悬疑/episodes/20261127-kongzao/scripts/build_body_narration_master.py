#!/usr/bin/env python3
"""Retiming helper for the existing body narration, preserving each spoken segment."""
from __future__ import annotations

import json
import math
import subprocess
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SKILL = Path.home() / ".codex/skills/jianying-draft-align/scripts"
sys.path.insert(0, str(SKILL))
sys.path.insert(0, str(Path(__file__).resolve().parents[5] / "shared/workflows/subtitles"))
from align import analyze_voice, bounds  # noqa: E402
from draft_codec import _decrypt_b64  # noqa: E402
from split_srt import split_cue, visible_len, write_srt  # noqa: E402

EP = Path(__file__).resolve().parents[1]
DRAFT_ROOT = Path.home() / "Movies/JianyingPro/User Data/Projects/com.lveditor.draft/11月27日 (1)"
OUTPUT = EP / "audio/body_narration_master.wav"
RETIME_JSON = EP / "story/retimed_voice_cues.json"
SRT = EP / "subtitles/悬疑_空灶_正文_v1.srt"
QA = EP / "qa/voice-retime.json"
GAP_US = 200_000
USEC = 1_000_000


def visible(text: str) -> str:
    return "".join(ch for ch in text if unicodedata.category(ch)[0] in {"L", "N"})


def extend_short_cues(cues: list[dict], minimum: float = 1.2) -> list[dict]:
    adjustments = []
    for index, cue in enumerate(cues):
        duration = cue["end"] - cue["start"]
        deficit = minimum - duration
        if deficit <= 0:
            continue

        previous_end = cues[index - 1]["end"] if index else 0.0
        next_start = cues[index + 1]["start"] if index + 1 < len(cues) else cue["end"]
        before_available = max(0.0, cue["start"] - previous_end)
        after_available = max(0.0, next_start - cue["end"])
        before = min(before_available, deficit / 2)
        after = min(after_available, deficit - before)
        before += min(before_available - before, deficit - before - after)
        after += min(after_available - after, deficit - before - after)
        if before + after > 0:
            cue["start"] -= before
            cue["end"] += after
            adjustments.append({"text": cue["text"], "extended_ms": round((before + after) * 1000)})
    return adjustments


def main() -> None:
    project = json.loads((DRAFT_ROOT / "Timelines/project.json").read_text(encoding="utf-8"))
    timeline_id = project["main_timeline_id"]
    data = _decrypt_b64((DRAFT_ROOT / "Timelines" / timeline_id / "draft_info.json").read_bytes())
    materials = data["materials"]
    audios = {item["id"]: item for item in materials.get("audios", [])}
    texts = {item["id"]: json.loads(item["content"]).get("text", "")
             for item in materials.get("texts", [])}
    captions = {segment["material_id"]: segment
                for track in data["tracks"] if track["type"] == "text"
                for segment in track.get("segments", [])}

    voice_source = []
    for track in data["tracks"]:
        if track["type"] != "audio":
            continue
        for segment in track.get("segments", []):
            material = audios.get(segment.get("material_id"), {})
            if material.get("type") != "text_to_audio":
                continue
            text_id = material.get("text_id")
            if text_id not in captions or text_id not in texts:
                raise ValueError("正文旁白分段缺少对应的剪映文字")
            voice_source.append((DRAFT_ROOT, segment, material, captions[text_id], texts[text_id]))
    voice_source.sort(key=lambda row: bounds(row[1])[0])
    if not voice_source:
        raise RuntimeError("No Jianying body narration segments found in the source draft")

    with ThreadPoolExecutor(max_workers=8) as pool:
        measured = list(pool.map(lambda row: analyze_voice(*row), voice_source))
    original_cues = json.loads((EP / "story/actual_voice_cues.json").read_text(encoding="utf-8"))
    if len(original_cues) != len(measured):
        raise ValueError("Measured Jianying narration count differs from the saved cue list")
    if visible("".join(row["jianying_text"] for row in original_cues)) != visible("".join(v.text for v in measured)):
        raise ValueError("Measured Jianying text differs from the saved narration cue list")

    retimed_cues = []
    new_onsets = []
    cursor = None
    for index, (voice, original) in enumerate(zip(measured, original_cues)):
        speech_duration = voice.offset - voice.onset
        if index == 0:
            onset = voice.onset
            start = 0
            end = voice.offset
        else:
            onset = cursor + GAP_US
            start = onset
            end = onset + speech_duration
        new_onsets.append(onset)
        retimed_cues.append({
            "start": start / USEC,
            "end": end / USEC,
            "text": original["text"],
            "jianying_text": original["jianying_text"],
            "original_start": voice.onset / USEC,
            "original_end": voice.offset / USEC,
        })
        cursor = end

    new_cues = []
    split_notes = []
    for cue in retimed_cues:
        pieces, notes = split_cue(cue, 20, allow_word_split=True)
        new_cues.extend(pieces)
        split_notes.extend(notes)
    if visible("".join(cue["text"] for cue in new_cues)) != visible("".join(row["text"] for row in original_cues)):
        raise ValueError("Retimed SRT text no longer matches the locked narration")
    if any(visible_len(cue["text"]) > 20 for cue in new_cues):
        raise ValueError("Retimed SRT contains a cue over 20 visible characters")
    caption_adjustments = extend_short_cues(new_cues)

    inputs = []
    filters = []
    previous_end = None
    source_gaps = []
    for index, voice in enumerate(measured):
        relative = Path(audios[voice.audio["material_id"]]["path"]).name
        source = DRAFT_ROOT / "textReading" / relative
        if not source.is_file():
            raise FileNotFoundError(f"Missing Jianying voice segment: {source.name}")
        new_onset = new_onsets[index]
        source_start = voice.source_start
        speed = float(voice.audio.get("speed", 1.0) or 1.0)
        target_duration = max(1, voice.duration - voice.tail)
        source_duration = max(1, round(target_duration * speed))
        source_end = source_start + source_duration
        clip_start = max(0, new_onset - voice.lead)
        inputs.extend(["-i", str(source)])
        filters.append(
            f"[{index}:a]aresample=48000,atrim=start={source_start / USEC:.6f}:end={source_end / USEC:.6f},"
            f"asetpts=PTS-STARTPTS,atempo={speed:.8f},adelay=delays={round(clip_start / 1000)}:all=1[v{index}]"
        )
        if previous_end is not None:
            source_gaps.append(voice.onset - previous_end)
        previous_end = voice.offset

    labels = "".join(f"[v{i}]" for i in range(len(measured)))
    filters.append(
        f"{labels}amix=inputs={len(measured)}:duration=longest:dropout_transition=0:normalize=0,"
        "alimiter=limit=0.95,apad=pad_dur=0.1[out]"
    )
    filter_script = EP / "logs/body-narration-retime.filter"
    filter_script.parent.mkdir(parents=True, exist_ok=True)
    filter_script.write_text(";\n".join(filters), encoding="utf-8")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    final_duration = retimed_cues[-1]["end"]
    output_duration = math.ceil(final_duration * 24 - 1e-9) / 24
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex_script", str(filter_script),
        "-map", "[out]", "-t", f"{output_duration:.6f}", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", str(OUTPUT)
    ], check=True)
    write_srt(new_cues, SRT)
    RETIME_JSON.write_text(json.dumps({
        "gap_ms": GAP_US / 1000,
        "source_draft": "11月27日 (1)",
        "voice_segments": len(measured),
        "source_median_gap_ms": sorted(source_gaps)[len(source_gaps) // 2],
        "retimed_gap_ms": GAP_US / 1000,
        "duration_seconds": round(final_duration, 6),
        "cues": retimed_cues,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    QA.write_text(json.dumps({
        "source_draft": "11月27日 (1)",
        "voice_segments": len(measured),
        "source_median_gap_ms": sorted(source_gaps)[len(source_gaps) // 2],
        "target_gap_ms": GAP_US / 1000,
        "body_duration_seconds": round(final_duration, 6),
        "audio_file_duration_seconds": round(output_duration, 6),
        "srt_cues": len(new_cues),
        "srt_max_visible_characters": max(visible_len(cue["text"]) for cue in new_cues),
        "split_notes": split_notes,
        "caption_adjustments": caption_adjustments,
        "audio_master": str(OUTPUT),
        "srt": str(SRT),
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"voice_segments": len(measured), "source_median_gap_ms": sorted(source_gaps)[len(source_gaps) // 2],
                      "new_gap_ms": GAP_US / 1000, "duration_seconds": round(final_duration, 3),
                      "srt_cues": len(new_cues), "audio": str(OUTPUT), "srt": str(SRT)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
