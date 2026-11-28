"""Prepare paragraph-level narration data and pre-voice QA artifacts."""
from __future__ import annotations

import json
import re
from pathlib import Path

EP = Path(__file__).resolve().parents[1]
script_path = EP / "story/script.md"
text = script_path.read_text(encoding="utf-8")

forbidden = [
    "蒙太奇", "镜头", "画面", "空镜", "特写", "远景", "近景", "中景", "全景",
    "静帧", "分屏", "转场", "淡入", "淡出", "画外音", "旁白", "字幕", "配音",
    "口播", "录音", "音效", "配乐", "调色", "构图", "打光", "第一帧", "最后一帧",
    "闪回", "素材",
]

chapter = "未分章"
paragraphs = []
for raw in text.splitlines():
    line = raw.strip()
    if not line:
        continue
    if line.startswith("## "):
        chapter = line[3:].strip()
        continue
    if line.startswith("# "):
        continue
    paragraphs.append({
        "id": f"P{len(paragraphs) + 1:03}",
        "chapter": chapter,
        "text": line,
        "visible_chars": len(re.sub(r"[^\u4e00-\u9fffA-Za-z0-9]", "", line)),
    })

hits = []
for p in paragraphs:
    found = [term for term in forbidden if term in p["text"]]
    if found:
        hits.append({"paragraph": p["id"], "terms": found, "text": p["text"]})

report = {
    "script": str(script_path),
    "paragraphs": len(paragraphs),
    "visible_chars": sum(p["visible_chars"] for p in paragraphs),
    "forbidden_term_hits": hits,
    "timeline_locked": False,
    "voice_alignment": "待剪映实际配音",
}
(EP / "qa/script-lint-prevoice.json").write_text(
    json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
(EP / "story/narration_paragraphs.json").write_text(
    json.dumps(paragraphs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
(EP / "story/voice_input.txt").write_text(
    "\n\n".join(p["text"] for p in paragraphs) + "\n", encoding="utf-8"
)
print(json.dumps({"paragraphs": len(paragraphs), "visible_chars": report["visible_chars"], "hits": len(hits)}, ensure_ascii=False))
