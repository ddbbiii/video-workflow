"""Read the saved Jianying draft and build exact-text SRT timing from its voice track."""
# /// script
# requires-python = ">=3.11"
# dependencies = ["cryptography", "jieba"]
# ///
from __future__ import annotations

import json
import re
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[5]
EP = Path(__file__).resolve().parents[1]
SKILL = Path.home() / ".codex/skills/jianying-draft-align/scripts"
sys.path.insert(0, str(SKILL))
sys.path.insert(0, str(ROOT / "shared/workflows/subtitles"))

from align import analyze_voice, bounds  # noqa: E402
from draft_codec import _decrypt_b64  # noqa: E402
from split_srt import split_cue, visible_len, write_srt  # noqa: E402

DRAFT_NAME = "11月27日 (1)"
DRAFT_STORE = Path.home() / "Movies/JianyingPro/User Data/Projects/com.lveditor.draft"


def visible(text: str) -> str:
    return "".join(ch for ch in text if unicodedata.category(ch)[0] in {"L", "N"})


def take_source_span(source: str, cursor: int, count: int) -> tuple[str, int]:
    start = cursor
    found = 0
    while cursor < len(source) and found < count:
        found += unicodedata.category(source[cursor])[0] in {"L", "N"}
        cursor += 1
    if found != count:
        raise ValueError("剪映旁白文字长度超出锁定旁白稿")
    opening = set("\"'“‘「『([{（【《")
    while cursor < len(source) and not visible(source[cursor]) and source[cursor] not in opening:
        cursor += 1
    return " ".join(source[start:cursor].split()).strip(), cursor


def main() -> int:
    root = DRAFT_STORE / DRAFT_NAME
    project = json.loads((root / "Timelines/project.json").read_bytes())
    timeline_id = project["main_timeline_id"]
    data = _decrypt_b64((root / "Timelines" / timeline_id / "draft_info.json").read_bytes())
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
            material = audios[segment["material_id"]]
            if material.get("type") != "text_to_audio":
                continue
            text_id = material.get("text_id")
            if text_id not in captions or text_id not in texts:
                raise ValueError("发现没有对应剪映文本的旁白片段")
            voice_source.append((root, segment, material, captions[text_id], texts[text_id]))
    voice_source.sort(key=lambda row: bounds(row[1])[0])
    if not voice_source:
        raise ValueError("当前草稿没有可识别的剪映朗读分段")

    with ThreadPoolExecutor(max_workers=8) as pool:
        measured = list(pool.map(lambda row: analyze_voice(*row), voice_source))

    source = (EP / "story/voice_input.txt").read_text(encoding="utf-8")
    source_visible = visible(source)
    cursor = 0
    actual_cues = []
    for voice in measured:
        text, cursor = take_source_span(source, cursor, len(visible(voice.text)))
        actual_cues.append({
            "start": 0.0 if not actual_cues else voice.onset / 1_000_000,
            "end": voice.offset / 1_000_000,
            "text": text,
            "jianying_text": voice.text,
            "caption_start": bounds(voice.caption)[0] / 1_000_000,
            "caption_end": bounds(voice.caption)[1] / 1_000_000,
        })
    if cursor < len(source) and visible(source[cursor:]):
        raise ValueError("剪映分段没有覆盖完整锁定旁白稿")
    if visible("".join(cue["jianying_text"] for cue in actual_cues)) != source_visible:
        raise ValueError("剪映文字与锁定旁白逐字校验不一致")

    split_cues = []
    split_notes = []
    for cue in actual_cues:
        pieces, notes = split_cue(cue, 20, allow_word_split=True)
        split_cues.extend(pieces)
        split_notes.extend(notes)
    if visible("".join(cue["text"] for cue in split_cues)) != source_visible:
        raise ValueError("拆分后的 SRT 与锁定旁白逐字校验不一致")
    if any(visible_len(cue["text"]) > 20 for cue in split_cues):
        raise ValueError("SRT 存在超过 20 个可见字的字幕")

    subtitles = EP / "subtitles"
    qa = EP / "qa"
    subtitles.mkdir(parents=True, exist_ok=True)
    qa.mkdir(parents=True, exist_ok=True)
    srt_path = subtitles / "悬疑_空灶_正文_v1.srt"
    write_srt(split_cues, srt_path)

    gaps = [round((right.onset - left.offset) / 1000)
            for left, right in zip(measured, measured[1:])]
    report = {
        "draft_name": DRAFT_NAME,
        "timeline_id": timeline_id,
        "voice_segments": len(measured),
        "source_visible_chars": len(source_visible),
        "caption_visible_chars": len(visible("".join(cue["jianying_text"] for cue in actual_cues))),
        "srt_cues": len(split_cues),
        "max_srt_visible_chars": max(visible_len(cue["text"]) for cue in split_cues),
        "first_voice_start_s": round(measured[0].onset / 1_000_000, 3),
        "last_voice_end_s": round(measured[-1].offset / 1_000_000, 3),
        "median_voice_gap_ms": sorted(gaps)[len(gaps) // 2] if gaps else None,
        "min_voice_gap_ms": min(gaps) if gaps else None,
        "max_voice_gap_ms": max(gaps) if gaps else None,
        "text_matches_locked_script": True,
        "timing_source": "Jianying text-to-speech segments and measured voice onsets/offsets",
        "split_notes": split_notes,
        "srt": str(srt_path),
    }
    (qa / "jianying-voice-import.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (EP / "story/actual_voice_cues.json").write_text(
        json.dumps(actual_cues, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
