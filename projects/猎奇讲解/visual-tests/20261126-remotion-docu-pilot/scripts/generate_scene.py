"""Generate the pilot's archive images with the active image channel."""

from __future__ import annotations

import argparse
import base64
import json
import os
import tempfile
import urllib.error
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
POLICY_PATH = Path(__file__).resolve().parents[5] / "shared" / "image-api" / "channel-policy.json"
OUTPUT = ROOT / "public" / "archive-marsh.png"
PROMPT = (
    "Use case: photorealistic-natural. Asset type: single still background for a fictional found-footage "
    "documentary camera-move test. A remote wetland field survey at blue hour, photographed on an old "
    "consumer camcorder from behind reeds. A large, unfamiliar long-necked deer-like animal stands "
    "partly hidden near a dark tree line, small in the frame and looking away, plausible animal anatomy, "
    "no fantasy glow. Damp reeds, shallow muddy water, distant low hills, uneven practical exposure, "
    "soft analog video texture, slight chroma noise, restrained natural green and charcoal palette. "
    "Keep the animal in the central third with enough environmental detail around it for a slow push-in. "
    "No text, no timestamp, no logos, no watermark, no collage, no illustration, no studio lighting."
)
NEWSPAPER_PROMPT = (
    "An authentic close-up documentary photograph of a real 1994 Chinese small-town newspaper clipping "
    "lying on a dark muted brown wooden archive desk, shot handheld at a shallow oblique angle almost "
    "from above, not a graphic mockup. One physical off-white newsprint sheet dominates the central 4:3 "
    "crop, with the right edge curling upward and casting a distinct contact shadow. Show an imperfect "
    "cut lower edge, pronounced crumple and a hard old diagonal fold in the lower third, tiny tears, "
    "visible porous pulp fibers and uneven gray-yellow oxidation. Soft warm raking light comes from "
    "upper left, revealing the relief of paper ripples with gentle focus falloff toward the far and near "
    "corners. Low-key observational documentary photography, restrained brown and tobacco tones, "
    "tactile, well exposed on the headline, no cinematic props or fingers. Only two clearly readable "
    "texts, typeset in imperfect slightly ink-bled black Chinese movable-type Songti, printed into "
    "the paper. Small masthead exactly \"北岸晚报\". On one wide line beneath it, dominant, "
    "large legible headline exactly \"芦苇滩发现异样鹿影\". Headline across central region "
    "between x=24% and x=77% and at y=40%, stays clearly in focus. Below it several tightly set "
    "narrow columns of much smaller Chinese newsprint soft enough that exact wording is indistinct, "
    "and a small coarse black-and-white halftone photo of a distant deer in reeds. Let page run out "
    "of frame on the left. Distinct fiber and surface variation even at preview size. No modern "
    "lettering, no border overlay, no decorative ink drawings, no hand annotation, no watermark, "
    "no other readable large headline, no glossy paper, no extreme yellow tint."
)


def generate(channel_name: str, channel: dict[str, str], key: str, prompt: str) -> bytes:
    base_override = {"new2": "IMAGE_API_BASE_URL_XXC", "dkl-b": "IMAGE_API_BASE_URL_DKL"}
    base_url = os.environ.get(base_override[channel_name], channel["base_url"]).rstrip("/")

    payload = json.dumps(
        {
            "model": channel["model"],
            "prompt": prompt,
            "size": channel["size"],
            "n": 1,
        }
    ).encode("utf-8")
    request = urllib.request.Request(
        f"{base_url}/images/generations",
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "OpenAI/Python 1.60.0",
        },
    )

    with urllib.request.urlopen(request, timeout=180) as response:
        result = json.load(response)

    item = (result.get("data") or [{}])[0]
    if item.get("b64_json"):
        return base64.b64decode(item["b64_json"])
    if item.get("url"):
        image_request = urllib.request.Request(item["url"], headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(image_request, timeout=120) as response:
            return response.read()
    raise ValueError("Image response contained no usable image")


def png_size(image: bytes) -> str:
    if len(image) < 33 or image[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR":
        raise ValueError("Image is not a PNG")
    width = int.from_bytes(image[16:20], "big")
    height = int.from_bytes(image[20:24], "big")
    return f"{width}x{height}"


def ensure_image(output: Path, prompt: str) -> None:
    if output.exists():
        print(f"Using existing {output.name} ({png_size(output.read_bytes())})")
        return

    policy = json.loads(POLICY_PATH.read_text(encoding="utf-8"))
    active = policy["policies"][policy["active"]]
    channels = [name for name in active["auto_fallback"] if name in {"new2", "dkl-b"}]
    for name in channels:
        channel = policy["channels"][name]
        key = os.environ.get(channel["key_env"], "").strip()
        if not key:
            print(f"{name}: missing {channel['key_env']}", flush=True)
            continue
        try:
            image = generate(name, channel, key, prompt)
            size = png_size(image)
            if size != channel["size"]:
                raise ValueError(f"Expected {channel['size']}, received {size}")
        except urllib.error.HTTPError as error:
            print(f"{name}: HTTP {error.code}", flush=True)
            continue
        except (OSError, ValueError) as error:
            print(f"{name}: {type(error).__name__}", flush=True)
            continue

        output.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=output.parent) as temp_dir:
            temp_image = Path(temp_dir) / output.name
            temp_image.write_bytes(image)
            try:
                os.link(temp_image, output)
            except FileExistsError:
                print(f"Using {output.name} generated by another run")
                return
        print(f"Saved {output.name} via {name} ({size}, {len(image)} bytes)")
        return
    raise SystemExit("No configured image channel could generate the pilot asset")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--newspaper-only", action="store_true")
    args = parser.parse_args()
    if not args.newspaper_only:
        ensure_image(OUTPUT, PROMPT)
    ensure_image(OUTPUT.with_name("newspaper-photo.png"), NEWSPAPER_PROMPT)
