#!/usr/bin/env python3
"""Map narration paragraphs to Jianying-derived subtitle timing."""
from __future__ import annotations

from bisect import bisect_right
from itertools import accumulate
import json
import re
from pathlib import Path

EP = Path(__file__).resolve().parents[1]


def norm(text: str) -> str:
    return re.sub(r"[^\u4e00-\u9fffA-Za-z0-9]", "", text)


def read_srt(path: Path) -> list[dict]:
    blocks = re.split(r"\n\s*\n", path.read_text(encoding="utf-8").strip())
    out = []
    for block in blocks:
        lines = block.splitlines()
        marker = next((i for i, line in enumerate(lines) if "-->" in line), None)
        if marker is None:
            continue
        start, end = [part.strip() for part in lines[marker].split("-->")]
        def seconds(value: str) -> float:
            h, m, rest = value.replace(",", ".").split(":")
            return int(h) * 3600 + int(m) * 60 + float(rest)
        text = " ".join(lines[marker + 1:]).strip()
        out.append({"start": seconds(start), "end": seconds(end), "text": text})
    return out


def main() -> int:
    paragraphs = json.loads((EP / "story/narration_paragraphs.json").read_text())
    cues = read_srt(EP / "subtitles/actual_voice.srt")
    full = norm("".join(cue["text"] for cue in cues))
    cue_ends = list(accumulate(len(norm(cue["text"])) for cue in cues))

    def boundary(offset: int) -> float:
        index = bisect_right(cue_ends, offset)
        if index == len(cues):
            return cues[-1]["end"]
        left = cue_ends[index - 1] if index else 0
        cue = cues[index]
        fraction = (offset - left) / (cue_ends[index] - left)
        return round(cue["start"] + fraction * (cue["end"] - cue["start"]), 6)

    cursor = 0
    rows = []
    for paragraph in paragraphs:
        target = norm(paragraph["text"])
        if not target or not full.startswith(target, cursor):
            raise ValueError(f"Paragraph {paragraph['id']} does not align to SRT text")
        end = cursor + len(target)
        start_seconds, end_seconds = boundary(cursor), boundary(end)
        rows.append(dict(paragraph, start=start_seconds, end=end_seconds,
                         duration=round(end_seconds - start_seconds, 6)))
        cursor = end
    if norm("".join(row["text"] for row in rows)) != full:
        raise ValueError("Paragraph timeline text does not match SRT text")
    output = EP / "story/timeline_actual.json"
    output.write_text(json.dumps({
        "source": "Jianying smart-caption timing",
        "duration": cues[-1]["end"],
        "paragraphs": rows,
    }, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"paragraphs": len(rows), "duration": cues[-1]["end"], "output": str(output)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
