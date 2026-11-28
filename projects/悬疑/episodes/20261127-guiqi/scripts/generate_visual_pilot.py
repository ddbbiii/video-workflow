#!/usr/bin/env python3
"""Generate six reusable visual pilot frames for the Gu Qi episode."""
# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "pillow"]
# ///
from __future__ import annotations

import hashlib
import importlib.util
import json
import shutil
import sys
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps, ImageDraw

EPISODE = Path(__file__).resolve().parents[1]
ROOT = Path(__file__).resolve().parents[5]
API_PATH = ROOT / "projects/悬疑/visual-tests/20261114-pilot-8shots/gen_pilot.py"
SPEC = importlib.util.spec_from_file_location("suspense_image_api", API_PATH)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Cannot load the workspace image API client")
api = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = api
SPEC.loader.exec_module(api)

POLICY = json.loads((ROOT / "shared/image-api/channel-policy.json").read_text(encoding="utf-8"))
POLICY_NAME = POLICY["active"]
CHANNEL_NAMES = POLICY["policies"][POLICY_NAME]["parallel_channels"]
CHANNELS = [dict(POLICY["channels"][name], name=name, policy=POLICY_NAME) for name in CHANNEL_NAMES]
POS, NEG, CEL = [api.read_block(name) for name in ("STYLE_POS", "STYLE_NEG", "CEL_BOOST")]

PILOT_DIR = EPISODE / "image/pilot"
RAW_DIR = PILOT_DIR / "raw"
REFERENCE_DIR = PILOT_DIR / "references"
CONTACT = EPISODE / "qa/visual-style-pilot.jpg"
REPORT = EPISODE / "qa/visual-style-pilot.json"
CHANNEL_LOCKS = {channel["name"]: threading.Lock() for channel in CHANNELS}

LINZHAO = (
    "One Chinese woman, age 29, lean average build, straight dark eyes, oval face, "
    "straight shoulder-length black hair with a soft side part, no glasses, no jewelry. "
    "Every view has the same face, hair, body proportions, dark charcoal cardigan and "
    "soft grey home clothes. Adult proportions, restrained expression, not glamorous."
)

PLATES = {
    "bedroom": (
        "Empty lived-in bedroom in an ordinary Chinese apartment at night, no people or silhouettes. "
        "Low wooden bed with a rumpled grey quilt, small bedside table, one smartphone face down, "
        "yellowed lamp shade, worn wall calendar with no legible marks, slippers by the bed. "
        "Peeling paint near the window and a dark water stain below the sill in clear focus. "
        "Cold blue-grey night light with one small warm bedside lamp."
    ),
    "bedroom_phone": (
        "Empty bedside close-up in the same ordinary Chinese bedroom, no people or silhouettes. "
        "One smartphone on a scratched wooden bedside table beside a plain water glass and worn paperback. "
        "The phone screen is dark and blank with a single plain black square app icon, no letters, symbols, "
        "notification text, status bar or interface. A yellowed lamp base and peeling paint remain visible. "
        "Cold blue-grey night light, one small warm lamp."
    ),
    "apartment_entry": (
        "Older Chinese apartment entrance at daytime, no people. Worn metal community gate and scuffed "
        "stone threshold, taped repair on the door frame, faded wall paint, stacked plain parcels on a "
        "plastic stool, slippers at the doorway and a wall calendar without legible marks. Two visible areas "
        "of wear and one lived-in detail in the foreground. Cool overcast daylight, one warm stairwell lamp."
    ),
}

SHOTS = [
    {
        "id": "S01", "start": 0.000, "end": 1.833, "scene": "bedroom", "character": True,
        "content": "Wide view from the half-open bedroom door at 2 a.m. Lin Zhao has just woken and sits "
                   "upright at the edge of the bed, looking toward the vibrating phone on the bedside table. "
                   "Her posture is startled but quiet. Three-layer deep focus, door frame in foreground, bed "
                   "and woman in middle ground, worn window and curtain in background. No visible clock digits.",
    },
    {
        "id": "S02", "start": 1.833, "end": 7.667, "scene": "bedroom_phone", "character": False,
        "content": "Close evidence view from bed height: the same smartphone on the scratched bedside table, "
                   "its screen shows only one plain black square app icon on a dark blank screen. No app name, "
                   "letters, notification copy, status bar, digits or recognizable symbols. Phone is the clear "
                   "evidence prop and occupies at least one quarter of the image.",
    },
    {
        "id": "S03", "start": 7.667, "end": 14.433, "scene": "bedroom_phone", "character": True,
        "content": "Over-shoulder medium close view of Lin Zhao seated at the bed, one hand holding the phone. "
                   "She studies a dark notification area above the same plain black square app icon. The screen "
                   "must contain no readable text, letters, numbers, logos or interface details. Her face is "
                   "visible in profile with controlled unease; phone and hand remain clear in the foreground.",
    },
    {
        "id": "S04", "start": 14.433, "end": 27.100, "scene": "bedroom_phone", "character": True,
        "content": "Close side view of Lin Zhao's thumb pressing and holding the plain black square icon on "
                   "the phone. Her other hand steadies the phone above the rumpled grey quilt. The screen stays "
                   "otherwise blank, no text or UI. The black icon does not change. Crisp hand anatomy and "
                   "hard-edged cel shadows, worn wood and peeling wall remain readable.",
    },
    {
        "id": "S05", "start": 27.100, "end": 33.433, "scene": "bedroom", "character": True,
        "content": "From the doorway, Lin Zhao turns away and lowers herself back onto the bed, phone placed "
                   "face down on the bedside table. Her shoulders are tense, but she is trying to dismiss the "
                   "incident. Keep the room layout, wardrobe and hair consistent with the character reference. "
                   "Foreground doorway, middle-ground bed and woman, background window and worn curtain.",
    },
    {
        "id": "S06", "start": 33.433, "end": 52.200, "scene": "apartment_entry", "character": True,
        "content": "At the apartment entrance the next day, Lin Zhao receives one plain parcel from an "
                   "off-frame delivery worker. Show only her and one partial sleeve and hand at frame edge, no "
                   "second face. She looks down at the package, suddenly uneasy. The parcel has blank surfaces, "
                   "no label, writing, barcode or logo. Worn gate and taped doorframe anchor the scene.",
    },
]


def prepare_api() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    REFERENCE_DIR.mkdir(parents=True, exist_ok=True)
    (EPISODE / "image/final").mkdir(parents=True, exist_ok=True)
    (EPISODE / "qa/crops").mkdir(parents=True, exist_ok=True)
    api.HERE = EPISODE
    api.RAW = RAW_DIR
    api.CROPS = EPISODE / "qa/crops"
    api.TIMEOUT_S = 900


def prompt(content: str, character: bool) -> str:
    return "\n".join([POS, CEL if character else "", content, "Avoid: " + NEG])


def generate(tag: str, content: str, channel_index: int, reference: Path | None = None,
             character: bool = False) -> tuple[Path, dict]:
    existing = EPISODE / "image/final" / f"{tag}.png"
    existing_log = EPISODE / "logs" / f"{tag}.json"
    if existing.is_file() and existing_log.is_file():
        return existing, json.loads(existing_log.read_text(encoding="utf-8"))
    assigned = CHANNELS[channel_index % len(CHANNELS)]
    candidates = [assigned] + [item for item in CHANNELS if item["name"] != assigned["name"]]
    failures = []
    for channel in candidates:
        for attempt in range(1, 3):
            with CHANNEL_LOCKS[channel["name"]]:
                info = api.call(channel, prompt(content, character), {"tag": tag}, reference, attempt)
            if not info.get("ok"):
                failures.append({"channel": channel["name"], "attempt": attempt,
                                 "http_status": info.get("http_status"), "error": info.get("error")})
                if info.get("http_status") in {401, 403}:
                    break
                continue
            source = RAW_DIR / Path(info["file"]).name
            info["metrics"] = api.measure(source)
            problems = api.gate(info, channel)
            if problems:
                failures.append({"channel": channel["name"], "attempt": attempt,
                                 "quality_findings": problems})
                continue
            target = EPISODE / "image/final" / f"{tag}.png"
            shutil.move(str(source), str(target))
            record = {
                "shot_id": tag,
                "channel": channel["name"],
                "model": channel["model"],
                "policy": POLICY_NAME,
                "endpoint": channel["base_url"] + ("/images/edits" if reference else "/images/generations"),
                "price_cny": channel["price_cny"],
                "request_id": None,
                "reference": str(reference.relative_to(EPISODE)) if reference else None,
                "prompt": prompt(content, character),
                "size": info["dims"],
                "metrics": info["metrics"],
                "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
                "attempts": failures,
                "passed_technical_gates": True,
                "file": str(target.relative_to(EPISODE)),
            }
            (EPISODE / "logs").mkdir(exist_ok=True)
            (EPISODE / "logs" / f"{tag}.json").write_text(
                json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print("PILOT_READY", tag, channel["name"], info["dims"], flush=True)
            return target, record
    raise RuntimeError(f"Both configured image channels failed for {tag}: {failures}")


def make_reference(scene: Path, character: Path, tag: str) -> Path:
    with Image.open(scene) as image:
        scene_image = image.convert("RGB")
        scene_image.thumbnail((1100, 619), Image.Resampling.LANCZOS)
    with Image.open(character) as image:
        character_image = image.convert("RGB")
        character_image.thumbnail((1100, 619), Image.Resampling.LANCZOS)
    width = max(scene_image.width, character_image.width)
    canvas = Image.new("RGB", (width, scene_image.height + character_image.height), (50, 54, 60))
    canvas.paste(scene_image, ((width - scene_image.width) // 2, 0))
    canvas.paste(character_image, ((width - character_image.width) // 2, scene_image.height))
    path = REFERENCE_DIR / f"{tag}.png"
    canvas.save(path)
    return path


def build_contact_sheet(paths: list[Path]) -> None:
    width, cell_height, label_height, columns = 1200, 360, 40, 2
    rows = (len(paths) + columns - 1) // columns
    sheet = Image.new("RGB", (width, rows * (cell_height + label_height)), (24, 28, 34))
    draw = ImageDraw.Draw(sheet)
    for index, path in enumerate(paths):
        with Image.open(path) as image:
            cell = ImageOps.fit(image.convert("RGB"), (width // columns, cell_height),
                                method=Image.Resampling.LANCZOS)
        x, y = (index % columns) * (width // columns), (index // columns) * (cell_height + label_height)
        draw.text((x + 10, y + 8), path.stem, fill=(245, 245, 245))
        sheet.paste(cell, (x, y + label_height))
    sheet.save(CONTACT, quality=95)


def main() -> int:
    prepare_api()
    estimates = 1 + len(PLATES) + len(SHOTS)
    estimate_cost = sum(channel["price_cny"] for channel in CHANNELS) / len(CHANNELS) * estimates
    print(json.dumps({"pilot_images": len(SHOTS), "anchors": 1, "scene_plates": len(PLATES),
                      "maximum_requests": estimates, "estimated_cost_cny": round(estimate_cost, 2),
                      "channel_policy": POLICY_NAME}, ensure_ascii=False), flush=True)

    character_sheet, first_record = generate(
        "linzhao-anchor-sheet",
        "Character reference sheet only, four equal panels in a precise 2 by 2 grid with no visible borders. "
        "Top-left full-body front view, top-right exact 90-degree side view, bottom-left full-body back view, "
        "bottom-right close front face. The SAME adult Chinese woman age 29 in all four views, lean average "
        "build, oval face, straight dark eyes, shoulder-length black hair with a side part, no glasses or jewelry. "
        "Plain grey background, dark charcoal cardigan over soft grey home clothes, adult proportions, neutral "
        "expression. No props, scenery, labels, letters, numbers or watermark.",
        0, None, True)

    records = [first_record]
    plate_paths = {}
    plate_items = list(PLATES.items())
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = {
            pool.submit(generate, f"plate-{name}", content, index + 1, None, False): name
            for index, (name, content) in enumerate(plate_items)
        }
        for future, name in futures.items():
            plate_paths[name], record = future.result()
            records.append(record)

    pilot_paths = []
    def render_shot(index: int, shot: dict) -> tuple[Path, dict]:
        reference = None
        if shot["character"]:
            reference = make_reference(plate_paths[shot["scene"]], character_sheet, shot["id"])
        return generate(shot["id"], shot["content"], index + 4, reference, shot["character"])

    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(render_shot, index, shot) for index, shot in enumerate(SHOTS)]
        for future in futures:
            path, record = future.result()
            pilot_paths.append(path)
            records.append(record)

    build_contact_sheet(pilot_paths)
    report = {
        "policy": POLICY_NAME,
        "estimated_cost_cny": round(estimate_cost, 2),
        "character_sheet": str(character_sheet.relative_to(EPISODE)),
        "scene_plates": {key: str(path.relative_to(EPISODE)) for key, path in plate_paths.items()},
        "shots": [record for record in records if record["shot_id"].startswith("S")],
        "images": [str(path.relative_to(EPISODE)) for path in pilot_paths],
        "contact_sheet": str(CONTACT.relative_to(EPISODE)),
        "style_review_required": True,
    }
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"contact_sheet": str(CONTACT), "images": len(pilot_paths),
                      "all_images_passed_technical_gates": True}, ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
