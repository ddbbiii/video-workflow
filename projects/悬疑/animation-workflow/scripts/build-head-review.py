from pathlib import Path
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parents[1]
assets = root / "assets"
output = root / "output/body-review"
output.mkdir(parents=True, exist_ok=True)
ns = "{http://www.w3.org/2000/svg}"
ET.register_namespace("", ns[1:-1])
library = ET.parse(assets / "visitor-head-views.svg").getroot().find(ns + "defs")
pieces = [ET.tostring(library, encoding="unicode")]
ink = "#323838"


def label(x, y, text, size):
    return f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="middle">{text}</text>'


def portrait(view, expression, x, y, scale, bust=False):
    # The open collar covers the base of the neck in all six drawings.
    hem = 227 if bust else 113
    width = {"front": 83, "quarter": 74, "profile": 64}[view]
    coat = f'''<g stroke="{ink}" stroke-width="3.8" stroke-linejoin="round">
      <path fill="#718287" d="M-28 85 Q-48 92 -{width} 100 L-{width+3} {hem} H{width+3} L{width} 100 Q48 92 28 85 L0 114Z"/>
      <path fill="#b9a37b" d="M-22 91 L0 123 L22 91 Q0 107 -22 91Z"/>
      <path fill="#829194" d="M-28 86 L-36 93 L-6 122 L0 116Z M27 86 L33 93 L7 122 L0 116Z"/>
    </g>'''
    if bust:
        coat += f'<path d="M0 119 V226 M-{width-10} 137 l4 89 M{width-10} 137 l-4 89" fill="none" stroke="#485657" stroke-width="3"/>'
    return f'''<g transform="translate({x} {y}) scale({scale})">
      <use href="#{view}"/>{coat}
      <use href="#{expression}-{view}" stroke="{ink}" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    </g>'''


for column, (view, title) in enumerate([("front", "正面"), ("quarter", "四分之三侧面"), ("profile", "完整侧面")]):
    x = 305 + 398 * column
    pieces.append(label(x, 48, title, 25))
    for row, expression in enumerate(("closed", "smile")):
        pieces.append(portrait(view, expression, x, 188 + row * 270, 1.10))
    for dx, expression in [(-48, "closed"), (48, "smile")]:
        pieces.append(portrait(view, expression, x + dx, 655, .40, True))

for y, text in [(193, "闭嘴"), (463, "露齿"), (673, "半身")]:
    pieces.append(label(76, y, text, 19))
sheet = f'''<svg xmlns="{ns[1:-1]}" width="1320" height="776">
  <rect width="100%" height="100%" fill="#f6f5ee"/>
  <path d="M46 66H1274 M46 601H1274" stroke="#d3d3c8" stroke-width="1.5"/>
  <g fill="#344240" font-family="PingFang SC, sans-serif">{"".join(pieces)}</g></svg>'''
(output / "访客头部转面对照.svg").write_text(sheet, encoding="utf-8")
