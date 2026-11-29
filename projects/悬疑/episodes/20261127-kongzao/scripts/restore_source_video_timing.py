#!/usr/bin/env python3
"""Restore the body shot plan to the Jianying source timeline without retiming audio."""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

EP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path.home() / ".codex/skills/jianying-draft-align/scripts"))
from draft_codec import _decrypt_b64  # noqa: E402

SOURCE_DRAFT = Path.home() / "Movies/JianyingPro/User Data/Projects/com.lveditor.draft/11月27日 (1)"
USEC = 1_000_000


def main() -> None:
    project = json.loads((SOURCE_DRAFT / "Timelines/project.json").read_bytes())
    timeline_id = project["main_timeline_id"]
    source = _decrypt_b64((SOURCE_DRAFT / "Timelines" / timeline_id / "draft_info.json").read_bytes())
    plan_path = EP / "storyboard/SHOT_PLAN.json"
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    fps = plan["fps"]
    if not plan["shots"] or any("source_frames" not in shot for shot in plan["shots"]):
        raise ValueError("当前分镜计划缺少原始镜头帧数")

    target_frames = math.ceil(source["duration"] * fps / USEC)
    frame = 0
    for shot in plan["shots"]:
        shot["start_frame"] = frame
        shot["frames"] = shot["source_frames"]
        shot["start"] = frame / fps
        frame += shot["frames"]
        shot["end"] = frame / fps

    if frame > target_frames:
        raise ValueError("原始镜头计划超过源剪映时间线")
    final_shot_extension = target_frames - frame
    plan["shots"][-1]["frames"] += final_shot_extension
    plan["shots"][-1]["end"] = target_frames / fps
    plan["frames"] = target_frames
    plan["duration"] = target_frames / fps
    plan["timing_source"] = f"Unmodified Jianying source timeline: {SOURCE_DRAFT.name}"
    plan["source_voice_duration"] = source["duration"] / USEC
    plan["voice_segments"] = sum(
        len(track.get("segments", [])) for track in source["tracks"] if track.get("type") == "audio"
    )
    plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    report = {
        "source_draft": SOURCE_DRAFT.name,
        "voice_segments": plan["voice_segments"],
        "fps": fps,
        "source_voice_duration_seconds": round(source["duration"] / USEC, 6),
        "body_video_frames": target_frames,
        "body_video_duration_seconds": round(plan["duration"], 6),
        "shot_count": len(plan["shots"]),
        "final_shot_extended_frames": final_shot_extension,
    }
    (EP / "qa/source-timing.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps(report, ensure_ascii=False))


if __name__ == "__main__":
    main()
