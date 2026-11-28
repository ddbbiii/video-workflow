#!/usr/bin/env python3
"""Build an original-text SRT using the timing from a Jianying draft."""
# /// script
# requires-python = ">=3.10"
# dependencies = ["cryptography", "jieba"]
# ///
from __future__ import annotations

import argparse
import json
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[5]
ALIGN_TOOLS = Path.home() / ".codex/skills/jianying-draft-align/scripts"
sys.path.insert(0, str(ALIGN_TOOLS))
sys.path.insert(0, str(ROOT / "shared/workflows/subtitles"))
from draft_codec import _decrypt_b64
import split_srt


def visible(char: str) -> bool:
    return unicodedata.category(char)[0] in {"L", "N"}


def visible_text(text: str) -> str:
    return "".join(char for char in text if visible(char))


def extract_span(source: str, cursor: int, count: int) -> tuple[str, int]:
    start = cursor
    found = 0
    while cursor < len(source) and found < count:
        found += visible(source[cursor])
        cursor += 1
    if found != count:
        raise ValueError("字幕可见字数超出锁定旁白文本")
    opening = set("\"'“‘「『([{（【《")
    while cursor < len(source) and not visible(source[cursor]) and source[cursor] not in opening:
        cursor += 1
    text = " ".join(source[start:cursor].split())
    return text.strip(), cursor


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--draft-name", default="11月27日")
    parser.add_argument("--draft-store", type=Path,
                        default=Path.home() / "Movies/JianyingPro/User Data/Projects/com.lveditor.draft")
    parser.add_argument("--script", type=Path, default=ROOT / "projects/悬疑/episodes/20261127-guiqi/story/voice_input.txt")
    parser.add_argument("--output", type=Path, default=ROOT / "projects/悬疑/episodes/20261127-guiqi/subtitles/actual_voice.srt")
    parser.add_argument("--report", type=Path, default=ROOT / "projects/悬疑/episodes/20261127-guiqi/qa/actual_voice_srt.json")
    args = parser.parse_args()

    root = args.draft_store.expanduser().resolve() / args.draft_name
    project = json.loads((root / "Timelines/project.json").read_bytes())
    timeline_id = project["main_timeline_id"]
    raw = (root / "Timelines" / timeline_id / "draft_info.json").read_bytes()
    draft = _decrypt_b64(raw)

    texts = {
        item["id"]: json.loads(item["content"]).get("text", "")
        for item in draft["materials"]["texts"]
    }
    audio_materials = {item["id"]: item for item in draft["materials"]["audios"]}
    audio_tracks = [track for track in draft["tracks"] if track["type"] == "audio"]
    text_tracks = [track for track in draft["tracks"] if track["type"] == "text"]
    captions = {
        segment["material_id"]: segment
        for track in text_tracks
        for segment in track.get("segments", [])
    }
    if len(audio_tracks) != 1 or len(text_tracks) != 1:
        raise ValueError("草稿应有且只有一条旁白轨和一条字幕轨")

    voice_segments = sorted(
        audio_tracks[0].get("segments", []),
        key=lambda segment: segment["target_timerange"].get("start", 0),
    )
    source = args.script.read_text(encoding="utf-8")
    source_visible = visible_text(source)
    cursor = 0
    base_cues = []
    recognized_text = []
    for segment in voice_segments:
        audio = audio_materials[segment["material_id"]]
        text_id = audio.get("text_id")
        if text_id not in captions or text_id not in texts:
            raise ValueError("存在没有配套字幕片段的旁白素材")
        recognized = texts[text_id]
        recognized_text.append(recognized)
        count = len(visible_text(recognized))
        original, cursor = extract_span(source, cursor, count)
        timing = segment["target_timerange"]
        start = timing.get("start", 0) / 1_000_000
        end = (timing.get("start", 0) + timing["duration"]) / 1_000_000
        base_cues.append({"start": start, "end": end, "text": original})

    if visible_text("".join(recognized_text)) != source_visible:
        raise ValueError("剪映字幕与锁定旁白不一致，拒绝静默改写")

    cues = []
    notes = []
    for cue in base_cues:
        pieces, cue_notes = split_srt.split_cue(cue, 20, allow_word_split=True)
        cues.extend(pieces)
        notes.extend(cue_notes)

    if visible_text("".join(cue["text"] for cue in cues)) != source_visible:
        raise ValueError("拆分后字幕与锁定旁白不一致")
    if any(split_srt.visible_len(cue["text"]) > 20 for cue in cues):
        raise ValueError("拆分后仍有字幕超过 20 个可见字")
    if any(cue["end"] <= cue["start"] for cue in cues):
        raise ValueError("字幕出现无效时间范围")
    if any(current["start"] + 0.001 < previous["end"]
           for previous, current in zip(cues, cues[1:])):
        raise ValueError("字幕时间发生重叠")
    if not cues or cues[0]["start"] != 0:
        raise ValueError("正文首条字幕必须从 0 秒开始")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    split_srt.write_srt(cues, args.output)
    report = {
        "draft_name": args.draft_name,
        "timeline_id": timeline_id,
        "voice_segments": len(voice_segments),
        "source_visible_chars": len(source_visible),
        "recognized_visible_chars": len(visible_text("".join(recognized_text))),
        "caption_cues_before_split": len(base_cues),
        "caption_cues_after_split": len(cues),
        "max_visible_chars": max(split_srt.visible_len(cue["text"]) for cue in cues),
        "first_start_seconds": cues[0]["start"],
        "last_end_seconds": cues[-1]["end"],
        "word_split_notes": notes,
        "text_matches_source": True,
        "timing_source": "Jianying caption track",
        "srt": str(args.output),
    }
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
