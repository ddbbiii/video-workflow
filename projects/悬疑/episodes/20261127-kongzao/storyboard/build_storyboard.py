"""Map the locked narration paragraphs to Jianying-derived shot timing."""
from __future__ import annotations

import json
import math
import re
import unicodedata
from pathlib import Path

EP = Path(__file__).resolve().parents[1]
FPS = 24

BEATS = [
    ("E", "forest", "密林边的暴雨突然停在村界之外", [], False,
     "Wide view from the edge of dense southern Chinese mountain forest. A rain curtain stops at a dry stone path leading toward a small old hillside village, no people, no readable signs."),
    ("M", "forest", "徒步者从密林走向山坳中的石砌村落", ["protagonist"], True,
     "A lone Chinese male hiker in a dark green rain jacket and black hiking pack walks out of wet forest toward a stone village in a mountain basin. Rear three-quarter view, face hidden, wet jacket and pack."),
    ("C", "village_gate", "手机失去信号，电子罗盘指针失常", ["protagonist"], True,
     "Close view of the hiker's gloved hand holding a smartphone beside a small electronic compass whose needle spins. Screen has no legible interface or symbols, rain-dark stone path behind."),
    ("M", "village_gate", "村外暴雨仍在，村口石板路却干燥", ["protagonist"], True,
     "The hiker stands at the boundary between a storm-filled forest and a completely dry stone village lane. Show rain and wet leaves behind him, dry slabs and dry doorsteps ahead, no supernatural glow."),
    ("C", "village_gate", "机械表秒针走动，分针和时针停在四点十五分", ["protagonist"], True,
     "Close-up of a worn mechanical wristwatch on a wet hiking sleeve. The second hand is in motion while the minute and hour hands visibly indicate 4:15; plain uncluttered dial, no readable brand lettering."),
    ("E", "first_house", "第一户石屋木门虚掩在静止的村巷里", [], False,
     "Wide exterior of the first old stone village house, its weathered wooden door ajar onto a dark entry room. Wet garments drip from a courtyard line, worn threshold, no people."),
    ("M", "first_house", "堂屋供桌仍有祭品，线香烟笔直上升", [], False,
     "Interior of the first stone house, a small ancestral table with three simple food offerings and a clay incense burner. Three thin smoke trails rise perfectly straight in still air; worn floor, old household stools, no people."),
    ("C", "kitchen", "锅盖仍然滚烫，灶房火光未熄", ["protagonist"], True,
     "Close view of a single gloved hand cautiously touching the hot iron pot lid above a wood-fired stove. A small amber ember bed remains, sleeve is wet, no injury, no text."),
    ("M", "kitchen", "白粥仍翻滚，桌边碗筷像被突然丢下", [], False,
     "Steaming white rice porridge inside an uncovered black iron pot beside a wooden table set with four bowls and chopsticks. Two benches are crooked as if diners abruptly left, old lived-in kitchen, no people."),
    ("E", "village_lane", "接连几户院落都留着滴水衣物与暗红火星", [], False,
     "Deep view down a narrow old village lane past several open courtyards. Dripping laundry, dim red stove embers and untouched dishes repeat across separate homes, no residents visible."),
    ("M", "village_lane", "多户热菜与空座位共同指向突然离席", [], False,
     "A close but spacious evidence composition of one still-steaming dish, empty stools and an untouched place setting in a worn home. Preserve clear scale and ordinary domestic details, no hands, no readable text."),
    ("E", "theater", "古戏台孤立在空村尽头", [], False,
     "Wide view of a neglected village opera stage at the end of the empty lane. Old timber columns, faded red paper notices with no legible marks, moss at the stone base, no people."),
    ("C", "theater", "柱上的大红告示角落写满密集字迹", [], False,
     "Close-up of an aged red paper notice attached to a worn opera-stage column. Leave the paper blank for later typesetting, with a small empty lower corner reserved for the village rule, no generated letters."),
    ("M", "theater", "徒步者在告示前辨认封山送鬼的日期", ["protagonist"], True,
     "The hiker stands before the red paper on an old stage column, reading it from a slight side-back angle. Face mostly hidden, one hand near the paper without touching it, no generated writing."),
    ("C", "kitchen", "温米汤的茶碗已经被喝过一口", [], False,
     "Close view of a plain ceramic tea bowl with a small amount of warm rice soup remaining on a worn kitchen table. Faint steam, damp sleeve edge nearby but no person or text."),
    ("M", "kitchen", "徒步者意识到自己已经喝下米汤", ["protagonist"], True,
     "The hiker recoils beside the table, one hand near his mouth, shoulders tense. Keep the tea bowl visible in foreground; his wet dark green sleeve and backpack remain consistent, no exaggerated face."),
    ("E", "theater", "古戏台铜锣在无人触碰时刚刚震响", [], False,
     "The old bronze gong hanging deep inside the opera stage is caught just after a strike, with a subtle suspended vibration in its loose cord. Empty stage, worn wood, no performer."),
    ("C", "theater", "机械表的指针跳到五点整", ["protagonist"], True,
     "Close-up of the same worn mechanical wristwatch on the same wet hiking sleeve; the minute and hour hands now point to 5:00. Keep the same dial design and lighting as the earlier watch image, no brand text."),
    ("M", "village_doors", "沿街木门全部紧闭，门缝后传来低语", [], False,
     "Wide view of a silent village lane lined by tightly closed weathered wooden doors. Thin dark door seams recede into the distance, wet laundry stirs although the lane is still, no visible people."),
    ("M", "village_doors", "徒步者听见喊名却咬紧牙关不回应", ["protagonist"], True,
     "Rear view of the hiker frozen among closed village doors, jaw tense in a slight side angle but no clear face. His hands stay lowered and away from door handles, no figure behind the doors."),
    ("M", "cliff", "原路出口变成高耸青苔绝壁", [], False,
     "Wide shot from the village edge: a tall continuous moss-covered cliff now blocks the trail where the forest path should be. Scale is clear, the lane ends abruptly at stone, no people."),
    ("M", "cliff", "徒步者贴着绝壁寻找出口，身后村门同时打开", ["protagonist"], True,
     "The hiker moves along the base of the unbroken mossy cliff, one palm tracing the stone, while several village doors behind him swing open at once. No one stands in the doorways; keep the hiker's outfit consistent."),
]


def visible(text: str) -> str:
    return "".join(ch for ch in text if unicodedata.category(ch)[0] in {"L", "N"})


def main() -> None:
    paragraphs = json.loads((EP / "story/narration_paragraphs.json").read_text(encoding="utf-8"))
    retimed_cues = EP / "story/retimed_voice_cues.json"
    cue_source = retimed_cues if retimed_cues.is_file() else EP / "story/actual_voice_cues.json"
    cues = json.loads(cue_source.read_text(encoding="utf-8"))
    if len(paragraphs) != len(BEATS):
        raise ValueError(f"Expected {len(BEATS)} visual beats for {len(paragraphs)} narration paragraphs")

    spans = []
    offset = 0
    for cue in cues:
        count = len(visible(cue["text"]))
        spans.append((offset, offset + count, cue["start"], cue["end"]))
        offset += count
    if offset != sum(len(visible(p["text"])) for p in paragraphs):
        raise ValueError("Jianying cue text does not cover the narration paragraphs")

    def boundary(position: int, *, is_end: bool) -> float:
        for start, end, clip_start, clip_end in spans:
            if position < end or (is_end and position == end):
                fraction = (position - start) / max(1, end - start)
                return clip_start + (clip_end - clip_start) * fraction
        return spans[-1][3]

    rows = []
    cursor = 0
    for index, (paragraph, beat) in enumerate(zip(paragraphs, BEATS), 1):
        shot_type, scene_id, fact, character_ids, hands_visible, visual = beat
        text_length = len(visible(paragraph["text"]))
        start = 0.0 if index == 1 else boundary(cursor, is_end=False)
        cursor += text_length
        if index < len(paragraphs):
            # Hold the current visual through the natural pause before the next paragraph.
            end = boundary(cursor, is_end=False)
        else:
            end = cues[-1]["end"]
        rows.append({
            "id": f"S{index:02}",
            "shot_type": shot_type,
            "scene_id": scene_id,
            "cue": paragraph["text"],
            "fact": fact,
            "visual": visual,
            "line": "悬疑",
            "step": "single" if shot_type == "C" else "grid",
            "character_ids": character_ids,
            "has_character": bool(character_ids),
            "character_closeup": shot_type == "C" and bool(character_ids),
            "hands_visible": hands_visible,
            "evidence_id": "" if index not in {3, 5, 8, 11, 13, 16} else f"E{index:02}",
            "subject_class": "mechanical" if index in {5, 16} else "prop" if shot_type == "C" else "character" if character_ids else "environment",
            "push_ratio": 0,
            "needs_2048": shot_type == "C",
            "motion": "static",
            "start": start,
            "end": end,
            "visual_state": "wet hiker outside, dry impossible village boundary; old lived-in stone homes with maintained human traces",
            "continuity": "same dark green rain jacket and black hiking pack; no visible ghost, no readable generated writing",
        })

    frame = 0
    for row in rows:
        start_frame = round(row["start"] * FPS)
        end_frame = round(row["end"] * FPS)
        if start_frame < frame:
            start_frame = frame
        row["start_frame"] = start_frame
        row["frames"] = max(1, end_frame - start_frame)
        frame = start_frame + row["frames"]
        row["start"] = row["start_frame"] / FPS
        row["end"] = (row["start_frame"] + row["frames"]) / FPS

    report = {
        "fps": FPS,
        "frames": frame,
        "duration": frame / FPS,
        "timing_source": str(cue_source.relative_to(EP)),
        "voice_segments": len(cues),
        "shots": rows,
    }
    out = EP / "storyboard/SHOT_PLAN.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"shots": len(rows), "duration": report["duration"], "frames": frame, "out": str(out)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
