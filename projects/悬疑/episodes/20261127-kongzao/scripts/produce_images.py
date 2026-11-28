#!/usr/bin/env python3
"""Create and quality-check the visual assets for the Kongzao episode."""
from __future__ import annotations

import hashlib
import importlib.util
import json
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[3]
API_PATH = ROOT / "projects/悬疑/visual-tests/20261114-pilot-8shots/gen_pilot.py"
SPEC = importlib.util.spec_from_file_location("suspense_image_api", API_PATH)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Cannot load the configured image API client")
API = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = API
SPEC.loader.exec_module(API)

POLICY = json.loads((ROOT / "shared/image-api/channel-policy.json").read_text(encoding="utf-8"))
POLICY_NAME = POLICY["active"]
ACTIVE_POLICY = POLICY["policies"][POLICY_NAME]
CHANNEL_NAME = ACTIVE_POLICY["default_channel"]
CHANNEL = dict(POLICY["channels"][CHANNEL_NAME], name=CHANNEL_NAME, policy=POLICY_NAME)
if CHANNEL_NAME != "dkl-b":
    raise RuntimeError(f"Unexpected current suspense image channel: {CHANNEL_NAME}")

PLAN = json.loads((EP / "storyboard/SHOT_PLAN.json").read_text(encoding="utf-8"))
PILOT_IDS = ("S01", "S02", "S03", "S09", "S13", "S22")
INTRO = {
    "01": "At the exact boundary of a mountain village in a storm, one side is a wall of heavy rain and wet black forest, the other side is a completely dry stone lane and a silent old village. No people, no text, no supernatural figure. Strong immediate contrast, oppressive empty space.",
    "02": "Inside an old village kitchen, a black iron pot boils white rice porridge beside a table set with exactly four bowls and chopsticks. Two wooden benches sit crooked and empty. Steam is clear, the doorway opens to an empty courtyard, no people, no text, no supernatural figure. The ordinary meal feels interrupted at one exact instant.",
}
TITLE = (
    "An empty old village opera stage at night, viewed through a heavy half-open timber entrance door. "
    "A large bronze gong hangs from a visibly carved timber frame off-center in the middle distance. "
    "Show distinct beam joints, chipped red lacquer on the nearest column, uneven stone steps, cracked mortar, "
    "a blank faded red notice, and a rough woven stool. One small warm lantern lights the gong rim while cold "
    "blue-grey darkness holds the stage. Keep the lower center uncluttered for the existing title typography. "
    "No people, no readable writing, no lettering, no watermark."
)
ANCHOR = EP / "image/anchors/protagonist-sheet.png"
PLATES_DIR = EP / "image/plates"
PILOT_DIR = EP / "image/pilot"
FINAL_DIR = EP / "image/final"
LOG_DIR = EP / "logs/images"
RAW_DIR = EP / "image/pilot/raw"
CROPS_DIR = EP / "qa/image-crops"
CONTACT = EP / "qa/visual-style-pilot.jpg"
PILOT_REPORT = EP / "qa/visual-style-pilot.json"
STYLE_REVIEW = EP / "qa/visual-style-review.json"

SCENES = {
    "forest": (
        "An old foot trail at the edge of a southern Chinese mountain village during heavy rain. "
        "Wet dense forest ends at a dry stone path. A low hand-built retaining wall has chipped stones "
        "and dark water marks. Farther inside the village, faded laundry hangs beneath a weathered eave."
    ),
    "village_gate": (
        "A small old stone village entrance in a mountain basin, rain-soaked forest behind and dry "
        "stone paving ahead. The entrance stones are chipped and streaked with water, the wooden gate "
        "posts have worn paint and rusted hinges, an old bamboo basket rests by a household doorway."
    ),
    "first_house": (
        "Exterior of an old lived-in stone village house with a weathered wooden door and small courtyard. "
        "The threshold is chipped, damp stains darken the stone joints, dripping laundry hangs overhead, "
        "and worn household sandals sit by the door."
    ),
    "kitchen": (
        "An old Chinese mountain-village kitchen, wood-fired iron stove on one side and a worn table on the other. "
        "The plaster is stained by years of cooking, one tile is chipped, a thermos and stacked bowls show use, "
        "and an old cotton towel hangs from a wooden peg."
    ),
    "village_lane": (
        "A narrow stone lane through an old mountain village with open courtyards on both sides. "
        "The paving is uneven and worn, the stone walls have damp patches and chipped mortar, "
        "laundry drips from a line, and plain stools and bowls remain in the courtyards."
    ),
    "theater": (
        "A small old village opera stage at the end of a stone lane. The timber columns are scuffed, "
        "the red paper on one column is faded and blank, moss marks the stone base, and a worn bamboo "
        "stool and coil of rope remain near the empty stage."
    ),
    "village_doors": (
        "A narrow lived-in village lane lined with closed weathered wooden doors. Paint is rubbed away "
        "at hand height, stone thresholds are chipped and water-stained, laundry hangs above the lane, "
        "and a pair of worn sandals remains beside one doorway."
    ),
    "cliff": (
        "The old stone village exit ends at a tall continuous moss-covered cliff. The path stones are "
        "worn and cracked, the low retaining wall has chipped edges and damp stains, and a woven basket "
        "and worn sandals sit beside the last household doorway."
    ),
}

PROTAGONIST = (
    "One Chinese man, about 30 years old, adult proportions, average lean build, straight brows, "
    "short black hair, dark eyes, no facial hair, no glasses. He wears the same dark moss-green "
    "waterproof hiking jacket, black hiking backpack, dark hiking trousers, and dark trail shoes. "
    "His clothes and backpack are rain-soaked and slightly muddy, with restrained hard-edged stains. "
    "No wounds, blood, extra gear, or costume changes."
)

QUALITY = (
    "One complete full-frame 16:9 image. Clean flat fills describe rendering technique, not pristine "
    "physical condition. Apply the specified story-driven wear with restrained hard-edged shapes. "
    "Keep the subject and evidence readable, deep focus, asymmetrical composition, foreground occlusion, "
    "one controlled warm practical light against cold grey-blue ambient light."
)


def setup_api() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    CROPS_DIR.mkdir(parents=True, exist_ok=True)
    API.HERE = EP
    API.RAW = RAW_DIR
    API.CROPS = CROPS_DIR
    API.ANCH = EP / "image/anchors"
    API.TIMEOUT_S = 900


def prompt_for(content: str, *, cel: bool = False) -> str:
    pos = API.read_block("STYLE_POS")
    neg = API.read_block("STYLE_NEG")
    cel_block = API.read_block("CEL_BOOST") if cel else ""
    return "\n".join(part for part in (pos, cel_block, QUALITY, content, "Avoid: " + neg) if part)


def save_request(tag: str, prompt: str, reference: Path | None, destination: Path) -> dict:
    sidecar = LOG_DIR / f"{tag}.json"
    digest = hashlib.sha256(destination.read_bytes()).hexdigest() if destination.is_file() else None
    if destination.is_file() and sidecar.is_file():
        prior = json.loads(sidecar.read_text(encoding="utf-8"))
        if prior.get("sha256") == digest and prior.get("prompt") == prompt:
            return prior

    LOG_DIR.mkdir(parents=True, exist_ok=True)
    failures = []
    for attempt in range(1, ACTIVE_POLICY["retry"]["same_channel_max"] + 1):
        info = API.call(CHANNEL, prompt, {"tag": tag}, reference, attempt)
        if not info.get("ok"):
            failures.append({"attempt": attempt, "http_status": info.get("http_status"),
                             "error_type": info.get("error", {}).get("error", {}).get("code")
                             if isinstance(info.get("error"), dict) else "request_failed"})
            if info.get("http_status") in (401, 403):
                break
            continue

        source = EP / info["file"]
        info["metrics"] = API.measure(source)
        problems = API.gate(info, CHANNEL)
        if problems:
            failures.append({"attempt": attempt, "quality_findings": problems})
            continue

        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
        record = {
            "tag": tag,
            "channel": CHANNEL_NAME,
            "policy": POLICY_NAME,
            "model": CHANNEL["model"],
            "price_cny": CHANNEL["price_cny"],
            "size": info["dims"],
            "metrics": info["metrics"],
            "prompt": prompt,
            "reference": str(reference.relative_to(EP)) if reference else None,
            "attempts": failures,
            "sha256": hashlib.sha256(destination.read_bytes()).hexdigest(),
            "destination": str(destination.relative_to(EP)),
            "technical_gate": "PASS",
        }
        sidecar.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"READY {tag} {destination.relative_to(EP)}", flush=True)
        return record

    failure = {"tag": tag, "destination": str(destination.relative_to(EP)), "attempts": failures}
    sidecar.write_text(json.dumps(failure, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    raise RuntimeError(f"Image generation failed for {tag}; details recorded in {sidecar}")


def make_anchor() -> Path:
    if ANCHOR.is_file():
        return ANCHOR
    description = (
        "Character reference sheet, exact 2 by 2 layout with four equally sized views and no borders. "
        "The same single adult Chinese man, about 30, appears in every panel. Top-left front full-body view, "
        "top-right exact side full-body view, bottom-left back full-body view, bottom-right close front face. "
        f"{PROTAGONIST} Use a plain neutral grey background, relaxed neutral stance, hands visible and empty. "
        "No scenery, props, labels, letters, numbers, logos, or watermark."
    )
    prompt = prompt_for(description, cel=True)
    save_request("protagonist-anchor", prompt, None, ANCHOR)
    return ANCHOR


def make_plate(scene_id: str) -> Path:
    destination = PLATES_DIR / f"{scene_id}.png"
    if destination.is_file():
        return destination
    prompt = prompt_for(
        f"Empty environment plate for scene {scene_id}, no people or silhouettes. {SCENES[scene_id]} "
        "Establish the same recognizable spatial layout for later character composites. "
        "Do not add readable writing, signs, numbers, logos, supernatural figures, or extra doors."
    )
    save_request(f"plate-{scene_id}", prompt, None, destination)
    return destination


def compose_reference(plate: Path, anchor: Path, tag: str) -> Path:
    out = EP / "image/pilot/references" / f"{tag}.png"
    if out.is_file():
        return out
    width, height = 2048, 1152
    with Image.open(plate) as image:
        scene = image.convert("RGB").resize((width, height // 2), Image.Resampling.LANCZOS)
    with Image.open(anchor) as image:
        design = image.convert("RGB").resize((width, height // 2), Image.Resampling.LANCZOS)
    reference = Image.new("RGB", (width, height), (42, 45, 49))
    reference.paste(scene, (0, 0))
    reference.paste(design, (0, height // 2))
    out.parent.mkdir(parents=True, exist_ok=True)
    reference.save(out)
    return out


def shot_content(shot: dict) -> str:
    scene = SCENES[shot["scene_id"]]
    character = bool(shot["character_ids"])
    specificity = ""
    if shot["id"] == "S01":
        specificity = (
            " Revision 2. Make the rain boundary unmistakable: heavy falling rain and wet reflective stones occupy only "
            "the forest side on the left third. The stone lane and house thresholds on the village side are "
            "completely dry, matte, and free of raindrops or puddle reflections. Show a crisp diagonal boundary "
            "between rainy forest and dry village. No people."
        )
    elif shot["id"] == "S22":
        specificity = (
            " Show at least four separate village doors behind the hiker, each door leaf visibly swung open "
            "at the same moment. The dark doorways are empty. Keep the hiker in the foreground tracing the cliff."
        )
    return " ".join((
        f"Scene: {scene}",
        f"Visible fact to communicate: {shot['fact']}.",
        f"Shot description: {shot['visual']}",
        f"Visual continuity: {shot['visual_state']}. {shot['continuity']}.",
        f"Character: {PROTAGONIST}" if character else "No people, faces, hands, or silhouettes.",
        "Place the main subject near a third line, keep the evidence unobstructed and large enough to read, "
        "and include the foreground, middle ground, and background when the framing permits.",
        specificity,
        "No generated lettering or legible text, no UI, no watermark, no extra people, no monster, no gore."
    ))


def create_shot(shot: dict, destination: Path) -> dict:
    is_character = bool(shot["character_ids"])
    reference = None
    if is_character:
        plate = make_plate(shot["scene_id"])
        reference = compose_reference(plate, make_anchor(), shot["id"])
    prompt = prompt_for(shot_content(shot), cel=is_character or shot["shot_type"] == "C")
    return save_request(shot["id"], prompt, reference, destination)


def contact_sheet(paths: list[Path]) -> None:
    cell_w, cell_h, label_h, cols = 800, 450, 40, 2
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell_w, rows * (cell_h + label_h)), (22, 25, 28))
    draw = ImageDraw.Draw(sheet)
    for i, path in enumerate(paths):
        x, y = (i % cols) * cell_w, (i // cols) * (cell_h + label_h)
        draw.text((x + 12, y + 10), path.stem, fill=(245, 245, 245))
        with Image.open(path) as image:
            frame = image.convert("RGB").resize((cell_w, cell_h), Image.Resampling.LANCZOS)
        sheet.paste(frame, (x, y + label_h))
    CONTACT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(CONTACT, quality=94)


def run_pilot() -> None:
    setup_api()
    selected = [next(row for row in PLAN["shots"] if row["id"] == shot_id) for shot_id in PILOT_IDS]
    make_anchor()
    for shot in selected:
        target = PILOT_DIR / f"{shot['id']}.png"
        create_shot(shot, target)
    contact_sheet([PILOT_DIR / f"{row['id']}.png" for row in selected])
    PILOT_REPORT.write_text(json.dumps({
        "channel": CHANNEL_NAME,
        "policy": POLICY_NAME,
        "images": [f"image/pilot/{shot_id}.png" for shot_id in PILOT_IDS],
        "contact_sheet": str(CONTACT.relative_to(EP)),
        "status": "awaiting_visual_review",
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"PILOT_READY {CONTACT}")


def run_all() -> None:
    setup_api()
    if not STYLE_REVIEW.is_file() or json.loads(STYLE_REVIEW.read_text(encoding="utf-8")).get("status") != "pass":
        raise RuntimeError("Run the six-shot pilot and record a passing visual review before full production")
    pilot_set = set(PILOT_IDS)
    for shot in PLAN["shots"]:
        target = FINAL_DIR / f"{shot['id']}.png"
        if shot["id"] in pilot_set and (PILOT_DIR / target.name).is_file():
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(PILOT_DIR / target.name, target)
            pilot_log = LOG_DIR / f"{shot['id']}.json"
            if pilot_log.is_file():
                record = json.loads(pilot_log.read_text(encoding="utf-8"))
                record["destination"] = str(target.relative_to(EP))
                pilot_log.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n",
                                     encoding="utf-8")
                continue
        create_shot(shot, target)
    print(f"ALL_SHOTS_READY {len(PLAN['shots'])}")


def run_intro() -> None:
    setup_api()
    intro_dir = EP / "image/intro/v1"
    for number, content in INTRO.items():
        prompt = prompt_for(content, cel=False)
        save_request(f"intro-{number}", prompt, None,
                     intro_dir / f"悬疑_空灶_引入_{number}_v1.png")
    print("INTRO_READY 2")


def run_title() -> None:
    setup_api()
    destination = EP / "image/intro/v1/悬疑_空灶_标题页_v1.png"
    prompt = prompt_for(TITLE, cel=False)
    save_request("intro-title", prompt, None, destination)
    with Image.open(destination) as image:
        image.convert("RGB").resize((1920, 1080), Image.Resampling.LANCZOS).save(destination)
    sidecar = LOG_DIR / "intro-title.json"
    record = json.loads(sidecar.read_text(encoding="utf-8"))
    record["size"] = [1920, 1080]
    record["sha256"] = hashlib.sha256(destination.read_bytes()).hexdigest()
    sidecar.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("TITLE_READY", destination)


if __name__ == "__main__":
    setup_api()
    mode = sys.argv[1] if len(sys.argv) > 1 else "pilot"
    if mode == "pilot":
        run_pilot()
    elif mode == "all":
        run_all()
    elif mode == "intro":
        run_intro()
    elif mode == "title":
        run_title()
    else:
        raise SystemExit("Usage: produce_images.py [pilot|all]")
