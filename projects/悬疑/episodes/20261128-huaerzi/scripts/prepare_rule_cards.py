"""Render the approved rule-card style and bind it to actual narration times."""
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
SIZE = (1920, 1080)
FONT = "/System/Library/Fonts/Hiragino Sans GB.ttc"


def render(label, rule):
    overlay = Image.new("RGBA", SIZE, (0, 0, 0, 87))
    entries = [(label, 62, "#FFFFFF", 3), *[(line, 100, "#D83A46", 5) for line in wrap(rule)]]
    layers = []
    for text, size, color, stroke in entries:
        font = ImageFont.truetype(FONT, size, index=2)
        left, top, right, bottom = font.getbbox(text, stroke_width=stroke)
        line = Image.new("RGBA", (right - left, bottom - top))
        ImageDraw.Draw(line).text((-left, -top), text, font=font, fill=color,
                                  stroke_width=stroke, stroke_fill="#0B0C0F")
        layers.append(line.crop(line.getbbox()))
    gaps = [44] + [20] * (len(layers) - 2)
    top = (SIZE[1] - sum(layer.height for layer in layers) - sum(gaps)) // 2
    for layer, gap in zip(layers, [*gaps, 0]):
        overlay.alpha_composite(layer, ((SIZE[0] - layer.width) // 2, top))
        top += layer.height + gap
    return overlay


def wrap(text):
    font = ImageFont.truetype(FONT, 100, index=2)
    lines, line = [], ""
    for char in text:
        if line and font.getlength(line + char) > 1390:
            lines.append(line)
            line = ""
        line += char
    if line:
        lines.append(line)
    if len(lines) > 3:
        raise ValueError("Rule exceeds the card layout")
    return lines


def main():
    voice = (EP / "story/voice_input.txt").read_text()
    cards = re.findall(r"^(规则[一二三])。(.+)$", voice, re.MULTILINE)
    cues = []
    for block in re.split(r"\n\s*\n", (EP / "subtitles/actual_voice.srt").read_text().strip()):
        index, timing, text = block.splitlines()
        cues.append((text, timing))
    output = EP / "video/rules"
    output.mkdir(parents=True, exist_ok=True)
    timings = []
    for index, (label, rule) in enumerate(cards, 1):
        key = rule.split("，", 1)[0]
        matched = [(text, timing) for text, timing in cues if key in text]
        if len(matched) != 1:
            raise ValueError(f"Could not uniquely locate {label} in narration cues")
        _, timing = matched[0]
        start, end = timing.split(" --> ")
        path = f"rule-{index:02d}.png"
        render(label, rule).save(output / path)
        timings.append({"label": label, "text": rule, "file": path,
                        "timing": timing, "fade_ms": 150})
    (output / "timing.json").write_text(json.dumps(timings, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
