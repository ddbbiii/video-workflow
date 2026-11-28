#!/usr/bin/env python3
"""Hydrate the confirmed Jianying horror combination preset for Kongzao."""
from __future__ import annotations

import json
import shutil
import sys
from datetime import datetime
from pathlib import Path

from PIL import Image, ImageOps

EP = Path(__file__).resolve().parents[1]
USER_DATA = Path.home() / "Movies/JianyingPro/User Data"
DRAFTS_ROOT = USER_DATA / "Projects/com.lveditor.draft"
DRAFT_NAME = sys.argv[1] if len(sys.argv) > 1 else "悬疑_空灶_恐怖主题整合_v1"
DRAFT_DIR = DRAFTS_ROOT / DRAFT_NAME
PRESET_JSON = USER_DATA / "Presets/Combination/Presets/恐怖主题/preset_draft/draft_content.json"
SOURCE_SUBDRAFTS = DRAFTS_ROOT / "悬疑-归期/subdraft"
INTRO_DIR = EP / "image/intro/v1"
MICROSECONDS_PER_SECOND = 1_000_000

INTRO_FIRST = "屋内桌上摆着四副碗筷，椅子上却不见一个人影。"
INTRO_SECOND = "山里还在下暴雨。可只隔了一步，村里的石板路竟然是干的。"
INTRO_DURATIONS = {
    "F7B30540-0513-4055-B625-F784A73BAD87": 7_000_000,
    "12DC4EDD-010A-465D-8445-1C18D79004EA": 8_000_000,
    "F23C35EB-9335-4CF9-B589-3D64B7832D20": 2_733_333,
}


def by_id(items: list[dict], item_id: str) -> dict:
    return next(item for item in items if item.get("id") == item_id)


def set_range(segment: dict, start: int, duration: int) -> None:
    target = segment.setdefault("target_timerange", {})
    target["start"] = start
    target["duration"] = duration
    source = segment.get("source_timerange")
    if isinstance(source, dict):
        source["start"] = 0
        source["duration"] = duration


def replace_text(subdraft: dict, text: str, *, title: bool = False) -> None:
    materials = subdraft["materials"]
    text_material = next(item for item in materials.get("texts", [])
                         if json.loads(item["content"]).get("text"))
    content = json.loads(text_material["content"])
    content["text"] = text
    for style in content.get("styles", []):
        span = style.get("range")
        if not isinstance(span, list) or len(span) != 2:
            continue
        if title and span[0] >= 7:
            span[1] = len(text)
        elif not title:
            span[0], span[1] = 0, len(text)
    text_material["content"] = json.dumps(content, ensure_ascii=False)


def set_photo(subdraft: dict, image_path: Path, material_name: str) -> None:
    video = next(item for item in subdraft["materials"].get("videos", [])
                 if item.get("type") == "photo")
    video["path"] = str(image_path)
    video["material_name"] = material_name


def remove_old_story_tts(subdraft: dict) -> None:
    materials = subdraft["materials"]
    old_ids = {item["id"] for item in materials.get("audios", [])
               if item.get("type") == "text_to_audio"}
    for track in subdraft.get("tracks", []):
        if track.get("type") == "audio":
            track["segments"] = [segment for segment in track.get("segments", [])
                                 if segment.get("material_id") not in old_ids]
    materials["audios"] = [item for item in materials.get("audios", [])
                           if item.get("id") not in old_ids]


def build_cover(source: Path, destination: Path) -> None:
    with Image.open(source) as image:
        thumbnail = ImageOps.fit(image.convert("RGB"), (320, 180), method=Image.Resampling.LANCZOS)
    thumbnail.save(destination, quality=88)


def main() -> None:
    if not DRAFT_DIR.is_dir():
        raise FileNotFoundError(f"Create the target draft with Jianying MCP first: {DRAFT_DIR}")
    target_content = DRAFT_DIR / "draft_content.json"
    created = json.loads(target_content.read_text(encoding="utf-8"))
    if created.get("tracks"):
        raise RuntimeError("Target folder is not a fresh MCP-created draft")

    data = json.loads(PRESET_JSON.read_text(encoding="utf-8"))
    total_duration = sum(INTRO_DURATIONS.values())
    now = int(datetime.now().timestamp())
    data["id"] = created["id"]
    data["name"] = DRAFT_NAME
    data["create_time"] = now
    data["update_time"] = now
    data["duration"] = total_duration

    preset_track = next(track for track in data["tracks"] if track.get("type") == "video")
    preset_segment = preset_track["segments"][0]
    set_range(preset_segment, 0, total_duration)
    root_video = next(item for item in data["materials"].get("videos", [])
                      if item.get("type") == "video")
    root_video["duration"] = total_duration
    root_video["material_name"] = "恐怖主题_空灶"

    nested = {entry["draft"]["id"]: entry for entry in data["materials"].get("drafts", [])}
    first = nested["F7B30540-0513-4055-B625-F784A73BAD87"]["draft"]
    second = nested["12DC4EDD-010A-465D-8445-1C18D79004EA"]["draft"]
    title = nested["F23C35EB-9335-4CF9-B589-3D64B7832D20"]["draft"]
    master = nested["3F4EF050-1D10-4067-ADA0-F7ADF1B8D348"]["draft"]

    replace_text(first, INTRO_FIRST)
    replace_text(second, INTRO_SECOND)
    replace_text(title, "一口气看完\n\n《空灶》", title=True)
    set_photo(first, INTRO_DIR / "悬疑_空灶_引入_02_v1.png", "悬疑_空灶_引入_01_v1.png")
    set_photo(second, INTRO_DIR / "悬疑_空灶_引入_01_v1.png", "悬疑_空灶_引入_02_v1.png")
    set_photo(title, INTRO_DIR / "悬疑_空灶_标题页_v1.png", "悬疑_空灶_标题页_v1.png")
    remove_old_story_tts(first)
    remove_old_story_tts(second)

    child_durations = {
        "F7B30540-0513-4055-B625-F784A73BAD87": INTRO_DURATIONS["F7B30540-0513-4055-B625-F784A73BAD87"],
        "12DC4EDD-010A-465D-8445-1C18D79004EA": INTRO_DURATIONS["12DC4EDD-010A-465D-8445-1C18D79004EA"],
        "F23C35EB-9335-4CF9-B589-3D64B7832D20": INTRO_DURATIONS["F23C35EB-9335-4CF9-B589-3D64B7832D20"],
    }
    for child_id, duration in child_durations.items():
        child = nested[child_id]["draft"]
        child["duration"] = duration
        for track in child.get("tracks", []):
            if track.get("type") == "video" or track.get("type") == "text":
                for segment in track.get("segments", []):
                    set_range(segment, 0, duration)
            elif track.get("type") == "effect":
                for segment in track.get("segments", []):
                    old = segment.get("target_timerange", {}).get("duration", 0)
                    if old >= 1_000_000:
                        set_range(segment, 0, duration)

    child_start = 0
    master_sequence = [
        "F7B30540-0513-4055-B625-F784A73BAD87",
        "12DC4EDD-010A-465D-8445-1C18D79004EA",
        "F23C35EB-9335-4CF9-B589-3D64B7832D20",
    ]
    for segment, child_id in zip(master["tracks"][0]["segments"], master_sequence, strict=True):
        duration = child_durations[child_id]
        set_range(segment, child_start, duration)
        material = by_id(master["materials"]["videos"], segment["material_id"])
        material["duration"] = duration
        child_start += duration
    master["duration"] = total_duration

    for entry in data["materials"].get("drafts", []):
        child = entry["draft"]
        child_id = child["id"]
        folder = DRAFT_DIR / "subdraft" / child_id
        folder.mkdir(parents=True, exist_ok=True)
        config = json.loads((SOURCE_SUBDRAFTS / child_id / "sub_draft_config.json").read_text(encoding="utf-8"))
        config["name"] = {
            "3F4EF050-1D10-4067-ADA0-F7ADF1B8D348": "空灶片头组合",
            "F23C35EB-9335-4CF9-B589-3D64B7832D20": "空灶标题页",
            "12DC4EDD-010A-465D-8445-1C18D79004EA": "空灶引入02",
            "F7B30540-0513-4055-B625-F784A73BAD87": "空灶引入01",
        }[child_id]
        config["rough_cut_duration"] = child["duration"]
        (folder / "sub_draft_config.json").write_text(json.dumps(config, ensure_ascii=False, indent=2), encoding="utf-8")
        (folder / "draft_content.json").write_text(json.dumps(child, ensure_ascii=False), encoding="utf-8")
        cover_source = {
            "3F4EF050-1D10-4067-ADA0-F7ADF1B8D348": INTRO_DIR / "悬疑_空灶_标题页_v1.png",
            "F23C35EB-9335-4CF9-B589-3D64B7832D20": INTRO_DIR / "悬疑_空灶_标题页_v1.png",
            "12DC4EDD-010A-465D-8445-1C18D79004EA": INTRO_DIR / "悬疑_空灶_引入_01_v1.png",
            "F7B30540-0513-4055-B625-F784A73BAD87": INTRO_DIR / "悬疑_空灶_引入_02_v1.png",
        }[child_id]
        build_cover(cover_source, folder / "draft_cover.jpg")
        entry["name"] = config["name"]
        entry["draft_config_path"] = str(folder / "sub_draft_config.json")
        entry["draft_cover_path"] = str(folder / "draft_cover.jpg")
        entry["draft_file_path"] = str(folder / "draft_content.json")

    target_content.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"draft": DRAFT_NAME, "preset": "恐怖主题", "intro_seconds": total_duration / 1_000_000,
                      "segments": ["kitchen", "boundary", "title"],
                      "effects_preserved": ["轻故障干扰", "变色梦核", "负片频闪 II"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
