from pathlib import Path
import csv
import json
import re


EPISODE = Path(__file__).resolve().parents[1]


def main():
    narration = (EPISODE / "story/script-v1-locked.md").read_text()
    cues = dict(re.findall(r"^(S\d+) (.+)$", narration, re.M))
    locations = json.loads((EPISODE / "image/color-plan.json").read_text())["locations"]
    with (EPISODE / "storyboard/shots.tsv").open() as stream:
        rows = list(csv.DictReader(stream, delimiter="\t"))
    if list(cues) != [row["id"] for row in rows]:
        raise ValueError("分镜 ID 和旁白 ID 或顺序不一致")

    shots = []
    for row in rows:
        sid = row["id"]
        if row["scene"] not in locations or not 0 < len(row["fact"]) <= 40:
            raise ValueError(f"{sid} 缺场地或可见事实")
        cast = [] if row["cast"] == "none" else row["cast"].split("+")
        part = row["part"]
        if part == "face" and row["angle"] not in {"front", "three-quarter"}:
            raise ValueError(f"{sid} 脸部特写角度错误")
        shots.append(dict(
            id=sid, cue=cues[sid], shot_type=row["type"], scene_id=row["scene"], cast=row["cast"],
            closeup_part=part, view_angle=row["angle"], has_character=bool(cast), fact=row["fact"],
            line="人生体验", step="single", character_ids=cast, character_closeup=part == "face",
            hands_visible=part == "hand", evidence_id=sid if part in {"hand", "prop"} else "",
            subject_class="character" if cast else "environment", push_ratio=.095 if row["motion"] != "pan" else .06,
            needs_2048=False, visual=row["visual"], plate=row["plate"], motion=row["motion"],
            foley_requirement="无，正文视觉交付",
        ))
    output = {"episode": EPISODE.name, "shots": shots}
    (EPISODE / "image/shot-plan.json").write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(shots)} 镜，已校验旁白和场地")


if __name__ == "__main__":
    main()
