"""Select existing stills for a continuous picture track."""
import json
from pathlib import Path

episode = Path(__file__).resolve().parents[1]
plan = json.loads((episode / "story/timeline_actual.json").read_text())
fallback = {
    72: 73, 83: 84, 85: 86, 87: 88, 89: 88, 90: 88, 93: 92, 95: 94, 96: 94,
    98: 97, 99: 97, 100: 97, 102: 104, 103: 101, 105: 104,
    107: 97, 108: 97, 109: 94, 110: 111, 113: 112, 114: 112, 115: 112, 116: 112,
}
for row in plan["paragraphs"]:
    number = int(row["id"][1:])
    own = episode / f"image/final/{row['id']}.png"
    if own.is_file():
        row["image"] = own.name
    else:
        row["image"] = f"P{fallback.get(number, number):03}.png"
missing = {row["image"] for row in plan["paragraphs"]
           if not (episode / "image/final" / row["image"]).is_file()}
if missing:
    raise SystemExit("缺少镜头：" + ", ".join(sorted(missing)))
(episode / "story/picture_plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n")
