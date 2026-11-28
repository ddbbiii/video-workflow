#!/usr/bin/env python3
"""Package the D07 face pilot layers as an OpenRaster document."""
from __future__ import annotations

import io
import zipfile
from pathlib import Path

from PIL import Image

EP = Path(__file__).resolve().parents[1]
ASSET_DIR = EP / "characters/face-asset-pilot/d07-layered-master"
SOURCE = EP / "characters/face-candidates/raw/D07.png"
OUTPUT = ASSET_DIR / "d07-layered-face.ora"


def resized_png(image: Image.Image, size: tuple[int, int]) -> bytes:
    output = io.BytesIO()
    image.resize(size, Image.Resampling.LANCZOS).save(output, format="PNG")
    return output.getvalue()


def main() -> None:
    base = Image.open(SOURCE).convert("RGBA")
    repair = Image.open(ASSET_DIR / "face-skin-repair-mouth.png").convert("RGBA")
    grin = Image.open(ASSET_DIR / "mouth-wide-grin.png").convert("RGBA")
    merged = base.copy()
    merged.alpha_composite(repair)
    merged.alpha_composite(grin)

    stack = """<?xml version="1.0" encoding="UTF-8"?>
<image version="0.0.1" w="2048" h="1152" name="D07 layered face pilot" xres="72" yres="72">
  <stack>
    <layer name="Mouth - wide grin" src="data/layer0.png" opacity="1.0" visibility="visible" composite-op="svg:src-over" x="0" y="0" />
    <layer name="Face skin repair - mouth" src="data/layer1.png" opacity="1.0" visibility="visible" composite-op="svg:src-over" x="0" y="0" />
    <layer name="D07 identity base" src="data/layer2.png" opacity="1.0" visibility="visible" composite-op="svg:src-over" x="0" y="0" />
  </stack>
</image>
"""
    thumbnail = resized_png(merged, (256, 144))

    with zipfile.ZipFile(OUTPUT, "w") as archive:
        archive.writestr("mimetype", "image/openraster", compress_type=zipfile.ZIP_STORED)
        archive.writestr("stack.xml", stack, compress_type=zipfile.ZIP_DEFLATED)
        archive.writestr("mergedimage.png", resized_png(merged, base.size), compress_type=zipfile.ZIP_DEFLATED)
        archive.writestr("thumbnail.png", thumbnail, compress_type=zipfile.ZIP_DEFLATED)
        archive.writestr("data/layer0.png", resized_png(grin, base.size), compress_type=zipfile.ZIP_DEFLATED)
        archive.writestr("data/layer1.png", resized_png(repair, base.size), compress_type=zipfile.ZIP_DEFLATED)
        archive.writestr("data/layer2.png", resized_png(base, base.size), compress_type=zipfile.ZIP_DEFLATED)


if __name__ == "__main__":
    main()
