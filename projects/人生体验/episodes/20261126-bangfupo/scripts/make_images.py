from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import argparse
import base64
import fcntl
import hashlib
import importlib.util
from io import BytesIO
import json
import os
import time

from PIL import Image, ImageOps


EPISODE = Path(__file__).resolve().parents[1]
ROOT = EPISODE.parents[3]
POLICY = json.loads((ROOT / "shared/image-api/channel-policy.json").read_text())
ACTIVE = POLICY["policies"][POLICY["active"]]
CHANNELS = ACTIVE["parallel_channels"]
LOCKS = {channel: Lock() for channel in CHANNELS}
UNAVAILABLE = set()
STYLE = (
    "Single 16:9 hand-drawn story illustration. Detailed painted 2D backgrounds with confident "
    "organic linework, local material texture, ambient occlusion, believable spatial depth and motivated "
    "lighting. Every human is a compact 3.25-head-tall clothed drawn figure with a soft white-grey bald round head, "
    "no nose or hair, tiny black oval eyes, thin eyebrows, simple mouth and optional small C-shaped ears. "
    "Deep grey-brown drawn outlines, complete volumetric sleeves and shoes, restrained broad paint shadows "
    "and subtle bounced light; no realistic faces, stick limbs, or 3D rendering. Use shot-specific colors. "
    "No captions, logos, letters, numbers, watermarks, decorative graphic marks, or panels. Keep key action "
    "above the bottom fifth."
)
CHARACTERS = {
    "you": "Young adult man, visibly 18–21. Soft round white-grey head, small close-set oval eyes, slightly lifted right brow, "
           "slim compact frame, dusty blue overshirt open over warm ivory T-shirt, charcoal trousers, off-white sneakers.",
    "her": "Mature adult woman aged 38–41, same graphic convention, tall compact frame with poised straight shoulders, "
           "almond-like small black oval eyes, gently arched fine brows, small round gold stud at each ear, "
           "deep plum tailored jacket over cream top, dark straight trousers and burgundy loafers.",
    "friend": "Young adult male friend, round grey-white head, blunt short eyebrows, roomy olive work jacket, "
              "dark work trousers, plain teal lanyard with blank badge and brown work shoes.",
    "friend2": "Young adult male friend with low, slightly worried brows, rust-colored casual zip jacket, grey trousers and dark sneakers.",
    "guest": "Adult guest from her friend group, softly square round head, relaxed fine eyebrows, muted ochre cardigan over dark shirt.",
}
REUSABLE_PLATES = {
    "S02": "backgrounds/S01.png", "S06": "backgrounds/S01.png",
    "S09": "backgrounds/S08.png", "S11": "backgrounds/S08.png",
    "S15": "backgrounds/S08.png", "S17": "backgrounds/S08.png",
    "S18": "final/S16.png",
    "S24": "backgrounds/S23.png", "S26": "backgrounds/S20.png",
    "S34": "backgrounds/S33.png", "S35": "backgrounds/S29.png",
    "S37": "backgrounds/S05.png", "S40": "backgrounds/S39.png",
}
ANCHOR_STYLE = ROOT / "projects/人生体验/planning/refs/主角-多角度.jpg"
helper_path = ROOT / "projects/悬疑/visual-tests/20261114-pilot-8shots/gen_pilot.py"
helper_spec = importlib.util.spec_from_file_location("image_relay_helpers", helper_path)
helper = importlib.util.module_from_spec(helper_spec)
helper_spec.loader.exec_module(helper)


def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(".part")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    temp.replace(path)


def call_image(tag, prompt, index, output, reference=None, details=None):
    sidecar = EPISODE / "logs/requests" / f"{tag}.json"
    if output.exists() and sidecar.exists():
        previous = json.loads(sidecar.read_text())
        if previous.get("prompt") == prompt and previous.get("ok"):
            return output
    assigned = CHANNELS[index % len(CHANNELS)]
    attempts = []
    for channel in [assigned, *[name for name in CHANNELS if name != assigned]]:
        config = POLICY["channels"][channel]
        key = os.environ.get(config["key_env"])
        if not key or channel in UNAVAILABLE:
            continue
        for attempt in range(ACTIVE["retry"]["same_channel_max"]):
            endpoint = config["base_url"] + ("/images/edits" if reference else "/images/generations")
            fields = {"model": config["model"], "prompt": prompt, "size": config["size"], "n": 1}
            if reference:
                fields["n"] = "1"
                body, content_type = helper.multipart(fields, {"image": reference})
            else:
                body, content_type = json.dumps(fields).encode(), "application/json"
            row = dict(channel=channel, model=config["model"], endpoint=endpoint,
                       price_cny=config["price_cny"], attempt=attempt + 1)
            started = time.monotonic()
            try:
                lock_path = EPISODE / "logs" / f"{channel}.lock"
                lock_path.parent.mkdir(parents=True, exist_ok=True)
                with LOCKS[channel], lock_path.open("a") as process_lock:
                    fcntl.flock(process_lock, fcntl.LOCK_EX)
                    req = Request(endpoint, data=body, headers={
                        "Authorization": f"Bearer {key}", "Content-Type": content_type,
                        "User-Agent": helper.UA, "Accept": "application/json",
                    })
                    with urlopen(req, timeout=190) as response:
                        item = json.load(response)["data"][0]
                        row["request_id"] = response.headers.get("x-request-id")
                if item.get("b64_json"):
                    raw = base64.b64decode(item["b64_json"])
                else:
                    with urlopen(Request(item["url"], headers={"User-Agent": helper.UA}), timeout=100) as response:
                        raw = response.read()
                output.parent.mkdir(parents=True, exist_ok=True)
                with Image.open(BytesIO(raw)) as source:
                    source.load()
                    row["native_size"] = list(source.size)
                    expected = tuple(map(int, config["size"].split("x")))
                    if source.size != expected:
                        raise ValueError(f"尺寸 {source.size}，要求 {expected}")
                    converted = source.convert("RGB")
                    if details and details.get("stage") == "shot":
                        converted = ImageOps.fit(converted, (1920, 1080), method=Image.Resampling.LANCZOS)
                        row["normalization"] = "居中裁成 16:9 后以 Lanczos 转 1920×1080"
                    temp = output.with_suffix(".part")
                    converted.save(temp, format="PNG")
                    temp.replace(output)
                row.update(ok=True, elapsed_s=round(time.monotonic() - started, 1))
                attempts.append(row)
                save_json(sidecar, dict(
                    **row, assigned=assigned, fallback_from=assigned if channel != assigned else None,
                    policy=POLICY["active"], prompt=prompt, prompt_sha256=hashlib.sha256(prompt.encode()).hexdigest(),
                    output=str(output.relative_to(EPISODE)), reference=str(reference) if reference else None,
                    metadata=details, attempts=attempts, qa="解码与尺寸通过，待目检",
                ))
                print(f"{tag} {channel} OK {row['elapsed_s']}s", flush=True)
                return output
            except (OSError, ValueError, KeyError, IndexError) as error:
                row["error"] = type(error).__name__
                if isinstance(error, HTTPError):
                    row["http_status"] = error.code
                    payload = error.read(2048)
                    if b"insufficient_user_quota" in payload or error.code == 401:
                        UNAVAILABLE.add(channel)
                        row["credential_or_quota_unavailable"] = True
                attempts.append(row)
                save_json(sidecar, dict(ok=False, prompt=prompt, metadata=details, attempts=attempts))
                print(f"{tag} {channel} {row.get('http_status', row['error'])}", flush=True)
                if channel in UNAVAILABLE:
                    break
    raise RuntimeError(f"{tag} 未生成，见请求记录")


def make_character(character, index):
    prompt = (
        STYLE + " The attached sheet demonstrates only the line's round-head drawing and proportions. "
        "Create ONE new full-body character standing in relaxed three-quarter front view, centered on an evenly "
        "lit soft cool-grey backdrop. Head, ears, natural hands and footwear fully visible with margin. "
        "Do not copy the sample clothing, layout, characters or setting. "
        + CHARACTERS[character]
    )
    return call_image(
        f"anchor-{character}", prompt, index, EPISODE / "image/anchors" / f"{character}.png",
        ANCHOR_STYLE, {"stage": "character-anchor", "character": character,
                       "reference_role": "只取圆头画法与比例"},
    )


def compose_reference(background, characters, shot_id, faces_only=False):
    canvas = Image.new("RGB", (1920, 1080), (196, 196, 191))
    with Image.open(background) as image:
        plate = ImageOps.contain(image.convert("RGB"), (1275, 1060))
        canvas.paste(plate, ((1275 - plate.width) // 2, (1080 - plate.height) // 2))
    width = 625 // len(characters)
    for index, character in enumerate(characters):
        compact = EPISODE / "image/anchors-compact" / f"{character}.png"
        with Image.open(compact if compact.exists() else EPISODE / "image/anchors" / f"{character}.png") as image:
            center = image.width // 2
            portrait = image.crop((center - image.height // 3, 0, center + image.height // 3, image.height))
            if faces_only:
                portrait = portrait.crop((0, 0, portrait.width, round(portrait.height * .38)))
            portrait = ImageOps.contain(portrait.convert("RGB"), (width - 10, 1040))
            canvas.paste(portrait, (1285 + index * width + (width - portrait.width) // 2, (1080 - portrait.height) // 2))
    out = EPISODE / "image/references" / f"{shot_id}.jpg"
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out, quality=93)
    return out


def make_shot(row, index, locations):
    sid = row["id"]
    location = locations[row["scene_id"]]
    space = f"Location: {location['anchors']}. Light and color: {location['light']}. "
    stage = {**row, "reference_location": location}
    out = EPISODE / "image/final" / f"{sid}.png"
    characters = row["character_ids"]
    if not characters:
        return call_image(sid, STYLE + " " + space + " " + row["visual"] + " Empty of people and body parts.",
                          index, out, details={**stage, "stage": "shot"})
    plate_prompt = STYLE + " Empty environment plate for the following exact composition. " + space + row["plate"]
    plate_prompt += " No people, heads or body parts, including in reflections or frames."
    existing_plate = REUSABLE_PLATES.get(sid)
    background = EPISODE / "image" / existing_plate if existing_plate else None
    if background is not None and background.exists():
        plate_instruction = (
            " Left part of attachment establishes the space; right strip holds character references in left-to-right order."
            " Output a single full 16:9 frame. Preserve the key spatial anchors, adapting the actual camera angle to: "
            + row["plate"] + " "
        )
    else:
        background = call_image(f"plate-{sid}", plate_prompt, index,
                                EPISODE / "image/backgrounds" / f"{sid}.png", details={**stage, "stage": "plate"})
        plate_instruction = (
            " Left part of attachment is the exact space and camera angle, right strip holds character references "
            "in left-to-right order. Output a single full 16:9 frame, preserving the place, framing and light on the left. "
        )
    wedding = row["scene_id"] == "wedding"
    ref = compose_reference(background, characters, sid, faces_only=wedding)
    identities = " ".join(f"Reference {i + 1}: {CHARACTERS[character]}" for i, character in enumerate(characters))
    if wedding:
        identities = (
            "Right reference crops lock faces only. Ignore casual wardrobe in references. "
            "DRESS CODE: the young man wears a dusty blue tailored wedding suit with matching trousers, "
            "ivory dress shirt and dress shoes. The bride wears a bright ivory wedding dress with a plum sash "
            "and small gold earrings. Her dress is predominantly light ivory, NEVER a plum blazer or dark trousers."
        )
    prompt = (
        STYLE + plate_instruction +
        "Use the reference identities and proportions, never the neutral standing pose. " + identities + " " + space +
        row["visual"] + " No extra person unless explicitly described. No reference strip, crop marks or collage."
    )
    return call_image(sid, prompt, index, out, ref, {**stage, "stage": "shot",
                      "reference_roles": {"plate": str(background.relative_to(EPISODE)),
                                          "characters": characters}})


def parallel(tasks, make):
    queues = [[(index, value) for index, value in tasks if index % len(CHANNELS) == slot]
              for slot in range(len(CHANNELS))]

    def work(queue):
        failures = []
        for index, value in queue:
            try:
                make(value, index)
            except RuntimeError as error:
                failures.append(str(error))
                if UNAVAILABLE.issuperset(CHANNELS):
                    break
        return failures
    with ThreadPoolExecutor(max_workers=len(CHANNELS)) as pool:
        failures = [message for result in pool.map(work, queues) for message in result]
    if failures:
        raise RuntimeError("\n".join(failures))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("stage", choices=["preflight", "anchors", "shots"])
    parser.add_argument("ids", nargs="*")
    parser.add_argument("--only-dkl", action="store_true")
    args = parser.parse_args()
    if args.only_dkl:
        UNAVAILABLE.add("new2")
    if args.stage == "preflight":
        make_character("you", 0)
    elif args.stage == "anchors":
        parallel([(index, role) for index, role in enumerate(CHARACTERS) if not args.ids or role in args.ids],
                 make_character)
    else:
        rows = json.loads((EPISODE / "image/shot-plan.json").read_text())["shots"]
        locations = json.loads((EPISODE / "image/color-plan.json").read_text())["locations"]
        selected = [(index, row) for index, row in enumerate(rows) if not args.ids or row["id"] in args.ids]
        if not selected:
            parser.error("没有匹配的镜头号")
        parallel(selected, lambda row, index: make_shot(row, index, locations))


if __name__ == "__main__":
    main()
