"""Prepare a clean Jianying voice-input file and pre-voice QA report."""
from __future__ import annotations

import json
import re
from pathlib import Path

EP = Path(__file__).resolve().parents[1]
SCRIPT = EP / "story/script.md"
FORBIDDEN = (
    "蒙太奇", "镜头", "画面", "空镜", "特写", "远景", "近景", "中景", "全景",
    "静帧", "分屏", "四格", "拼图", "转场", "淡入", "淡出", "切至", "画外音",
    "旁白", "字幕", "配音", "口播", "录音", "音效", "配乐", "垫乐", "BGM",
    "调色", "画幅", "构图", "打光", "第一帧", "最后一帧", "卡点", "闪回", "素材",
)

paragraphs = []
chapter = ""
for raw in SCRIPT.read_text(encoding="utf-8").splitlines():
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

hits = [{"paragraph": item["id"], "terms": [term for term in FORBIDDEN if term in item["text"]],
         "text": item["text"]}
        for item in paragraphs if any(term in item["text"] for term in FORBIDDEN)]
report = {
    "script": str(SCRIPT),
    "paragraphs": len(paragraphs),
    "visible_chars": sum(item["visible_chars"] for item in paragraphs),
    "forbidden_term_hits": hits,
    "timeline_locked": False,
    "voice_alignment": "等待用户在剪映生成实际旁白",
}
(EP / "story/narration_paragraphs.json").write_text(
    json.dumps(paragraphs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
(EP / "story/voice_input.txt").write_text(
    "\n\n".join(item["text"] for item in paragraphs) + "\n", encoding="utf-8"
)
(EP / "qa/script-lint-prevoice.json").write_text(
    json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print(json.dumps({"paragraphs": len(paragraphs), "visible_chars": report["visible_chars"],
                  "forbidden_term_hits": len(hits)}, ensure_ascii=False))
