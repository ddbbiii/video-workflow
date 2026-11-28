#!/usr/bin/env python3
"""Build a non-destructive D07 layered-face pilot from two image edits."""
from __future__ import annotations

import base64
import importlib.util
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[3]
API_PATH = ROOT / "projects/悬疑/visual-tests/20261114-pilot-8shots/gen_pilot.py"
OUT = EP / "characters/face-asset-pilot/d07-layered-master"
SOURCE = EP / "characters/face-candidates/raw/D07.png"

spec = importlib.util.spec_from_file_location("suspense_image_api", API_PATH)
if spec is None or spec.loader is None:
    raise RuntimeError("Cannot load the configured image API client")
api = importlib.util.module_from_spec(spec)
spec.loader.exec_module(api)

OUT.mkdir(parents=True, exist_ok=True)
api.HERE = OUT
api.RAW = OUT / "api"
api.CROPS = OUT / "qa"
api.ANCH = OUT / "anchors"
for directory in (api.RAW, api.CROPS, api.ANCH):
    directory.mkdir(parents=True, exist_ok=True)


def run_edit(tag: str, prompt: str) -> Path:
    cached = api.RAW / f"{tag}.png"
    if cached.is_file():
        return cached
    result = api.call(
        api.active_channel(),
        prompt,
        {"tag": tag},
        SOURCE,
        1,
    )
    if not result.get("ok"):
        raise RuntimeError(json.dumps(result, ensure_ascii=False))
    return api.RAW / Path(result["file"]).name


def difference_mask(a: Image.Image, b: Image.Image, threshold: int = 24) -> Image.Image:
    aa = np.asarray(a.convert("RGB"), dtype=np.int16)
    bb = np.asarray(b.convert("RGB"), dtype=np.int16)
    distance = np.max(np.abs(aa - bb), axis=2)
    mask = (distance >= threshold).astype(np.uint8) * 255
    return Image.fromarray(mask, mode="L")


def ellipse_mask(size: tuple[int, int], box: tuple[int, int, int, int], feather: int = 12) -> Image.Image:
    mask = Image.new("L", size, 0)
    from PIL import ImageDraw

    ImageDraw.Draw(mask).ellipse(box, fill=255)
    if feather:
        mask = mask.filter(ImageFilter.GaussianBlur(feather))
    return mask


def save_layer(image: Image.Image, mask: Image.Image, path: Path) -> None:
    layer = image.convert("RGBA")
    layer.putalpha(mask)
    layer.save(path)


def main() -> None:
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)

    clean_prompt = (
        "Edit the supplied original D07 character portrait. Preserve the exact face silhouette, hair, ears, eyes, "
        "pupils, brows, nose, skin color, suit, collar, camera framing and dark background. Change only the lower "
        "mouth area: remove the existing smile, teeth, cheek creases and lip outline, then reconstruct a clean, "
        "unmarked patch of the same flat skin color. Do not change the eyes or any upper-face feature. Keep the "
        "simple 2D flat graphic style, dark outlines elsewhere, no text, no watermark, no extra people."
    )
    grin_prompt = (
        "Edit the supplied original D07 character portrait. Preserve the exact face silhouette, hair, ears, eyes, "
        "pupils, brows, nose, skin color, suit, collar, camera framing and dark background. Change only the lower "
        "mouth area into a broad fixed cold crescent grin inspired by the user-selected simple 2D suspense video: "
        "deep near-black mouth cavity, one pale tooth band divided into a few bold rectangular sections, corners "
        "stretched sideways and slightly upward, two taut cheek creases. Keep the eyes medium-sized and looking "
        "upward. Do not change any upper-face feature. No painterly texture, no gradients, no text, no watermark, no "
        "extra people."
    )

    clean = run_edit("d07-layer-clean-mouth", clean_prompt)
    grin = run_edit("d07-layer-wide-grin", grin_prompt)
    base = Image.open(SOURCE).convert("RGBA")
    clean_image = Image.open(clean).convert("RGBA")
    grin_image = Image.open(grin).convert("RGBA")

    # The face geometry is locked to D07. This ROI is an extraction boundary, not a new drawing.
    mouth_box = (835, 525, 1225, 705)
    roi = ellipse_mask(base.size, mouth_box, feather=6)
    diff = difference_mask(clean_image, grin_image, threshold=24)
    diff = diff.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(5))
    diff = Image.composite(diff, Image.new("L", base.size, 0), roi)
    repair_mask = roi
    save_layer(clean_image, repair_mask, OUT / "face-skin-repair-mouth.png")
    save_layer(grin_image, diff, OUT / "mouth-wide-grin.png")

    neutral = base.copy()
    neutral.alpha_composite(Image.open(OUT / "face-skin-repair-mouth.png").convert("RGBA"))
    neutral.save(OUT / "d07-layered-neutral-preview.png")

    composed = base.copy()
    composed.alpha_composite(Image.open(OUT / "face-skin-repair-mouth.png").convert("RGBA"))
    composed.alpha_composite(Image.open(OUT / "mouth-wide-grin.png").convert("RGBA"))
    composed.save(OUT / "d07-layered-wide-grin-preview.png")

    manifest = {
        "character": "D07",
        "source": str(SOURCE.relative_to(EP)),
        "status": "pilot-only",
        "coordinate_space": {"width": base.width, "height": base.height},
        "layers": [
            {"id": "face-base", "source": str(SOURCE.relative_to(EP)), "role": "identity anchor"},
            {"id": "face-skin-repair-mouth", "file": "face-skin-repair-mouth.png", "bbox": list(mouth_box), "role": "occlusion repair"},
            {"id": "mouth-wide-grin", "file": "mouth-wide-grin.png", "bbox": list(mouth_box), "role": "replaceable expression component"},
        ],
        "notes": [
            "The API edits are source plates only and are not approved final character art.",
            "Upper-face drift is excluded from the extracted mouth component by the fixed lower-face ROI.",
            "The next step is visual review of the recomposed preview before adding eyes or Rive import."
        ],
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
