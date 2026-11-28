#!/usr/bin/env python3
"""Compress shot boundaries by the same amount as the narration gaps."""
from __future__ import annotations

import json
import math
from pathlib import Path

EP = Path(__file__).resolve().parents[1]
GAP_SECONDS = 0.2
SOURCE_FRAMES = [105, 401, 290, 167, 283, 460, 317, 387, 512, 379, 132,
                 62, 294, 92, 186, 171, 281, 171, 219, 160, 218, 75]


def main() -> None:
    source_cues = json.loads((EP / "story/actual_voice_cues.json").read_text(encoding="utf-8"))
    retime_report = json.loads((EP / "qa/voice-retime.json").read_text(encoding="utf-8"))
    plan_path = EP / "storyboard/SHOT_PLAN.json"
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    fps = plan["fps"]
    if len(plan["shots"]) != len(SOURCE_FRAMES):
        raise ValueError("镜头数量与原始时间基准不一致")
    original_starts = []
    source_cursor = 0
    for shot, source_frames in zip(plan["shots"], SOURCE_FRAMES):
        original_starts.append(source_cursor / fps)
        shot["source_frames"] = source_frames
        source_cursor += source_frames
    original_gaps = [
        max(0.0, right["start"] - left["end"])
        for left, right in zip(source_cues, source_cues[1:])
    ]
    total_removed = sum(max(0.0, gap - GAP_SECONDS) for gap in original_gaps)

    def map_time(time_s: float) -> float:
        removed = 0.0
        for left, right, gap in zip(source_cues, source_cues[1:], original_gaps):
            gap_start = left["end"]
            gap_end = right["start"]
            reduction = max(0.0, gap - GAP_SECONDS)
            if time_s <= gap_start:
                return time_s - removed
            if time_s < gap_end:
                return gap_start - removed + min(time_s - gap_start, GAP_SECONDS)
            removed += reduction
        return time_s - removed

    original_duration = source_cursor / fps
    target_audio_duration = retime_report["body_duration_seconds"]
    final_frames = math.ceil(target_audio_duration * fps - 1e-9)
    frame_boundaries = [round(map_time(start) * fps) for start in original_starts]
    frame_boundaries.append(final_frames)
    if frame_boundaries[0] != 0 or any(a >= b for a, b in zip(frame_boundaries, frame_boundaries[1:])):
        raise ValueError("重排后镜头边界无效")

    for index, shot in enumerate(plan["shots"]):
        start_frame = frame_boundaries[index]
        end_frame = frame_boundaries[index + 1]
        shot["start_frame"] = start_frame
        shot["frames"] = end_frame - start_frame
        shot["start"] = start_frame / fps
        shot["end"] = end_frame / fps

    plan["frames"] = final_frames
    plan["duration"] = final_frames / fps
    plan["timing_source"] = "Jianying voice cues with 200 ms inter-segment gaps"
    plan["original_duration"] = original_duration
    plan["voice_segments"] = len(source_cues)
    plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    result = {
        "source_draft": retime_report["source_draft"],
        "voice_segments": len(source_cues),
        "shot_count": len(plan["shots"]),
        "original_duration_seconds": round(original_duration, 6),
        "target_audio_duration_seconds": round(target_audio_duration, 6),
        "final_video_duration_seconds": round(plan["duration"], 6),
        "source_median_gap_ms": retime_report["source_median_gap_ms"],
        "target_gap_ms": GAP_SECONDS * 1000,
        "removed_silence_seconds": round(total_removed, 6),
        "shots": [
            {"id": shot["id"], "start_frame": shot["start_frame"], "frames": shot["frames"],
             "start": shot["start"], "end": shot["end"]}
            for shot in plan["shots"]
        ],
    }
    (EP / "qa/visual-retime.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps({key: value for key, value in result.items() if key != "shots"}, ensure_ascii=False))


if __name__ == "__main__":
    main()
