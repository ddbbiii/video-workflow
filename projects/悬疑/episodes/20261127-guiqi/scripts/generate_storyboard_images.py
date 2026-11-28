#!/usr/bin/env python3
"""Generate one editable still per timed narration paragraph."""
# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "pillow"]
# ///
from __future__ import annotations

import hashlib
import importlib.util
import json
import re
import shutil
import sys
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

EP = Path(__file__).resolve().parents[1]
ROOT = Path(__file__).resolve().parents[5]
API_PATH = ROOT / "projects/悬疑/visual-tests/20261114-pilot-8shots/gen_pilot.py"
spec = importlib.util.spec_from_file_location("suspense_image_api", API_PATH)
if spec is None or spec.loader is None:
    raise RuntimeError("Cannot load image API")
api = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = api
spec.loader.exec_module(api)

policy = json.loads((ROOT / "shared/image-api/channel-policy.json").read_text())
policy_name = policy["active"]
channel_names = policy["policies"][policy_name].get("parallel_channels") or policy["policies"][policy_name]["enabled_channels"]
channels = [dict(policy["channels"][name], name=name, policy=policy_name) for name in channel_names]
locks = {channel["name"]: threading.Lock() for channel in channels}
unavailable_channels = set()
pos, neg, cel = [api.read_block(name) for name in ("STYLE_POS", "STYLE_NEG", "CEL_BOOST")]
anchor = EP / "image/final/linzhao-anchor-sheet.png"
out_dir = EP / "image/final"
log_dir = EP / "logs"
out_dir.mkdir(parents=True, exist_ok=True)
log_dir.mkdir(parents=True, exist_ok=True)
api.HERE = EP
api.RAW = EP / "image/raw"
api.CROPS = EP / "qa/crops"
api.RAW.mkdir(parents=True, exist_ok=True)
api.CROPS.mkdir(parents=True, exist_ok=True)
api.TIMEOUT_S = 160

SCENES = {
    "第一章": "ordinary older Chinese apartment bedroom or apartment entrance, worn lived-in surfaces",
    "第二章": "ordinary Chinese convenience store, apartment corridor, balcony plant, or small phone repair counter",
    "第三章": "older Chinese residential fruit stall at dusk, oranges and apple crates, quiet street edge",
    "第四章": "ordinary Chinese office building entrance, delivery pickup point, city intersection and scooter",
    "第五章": "older Chinese family apartment, kitchen refrigerator, locked balcony door, hospital corridor",
    "第六章": "small Chinese rental room at night, apartment door and lock, news image on a blank phone screen",
}


def has_number(text: str) -> bool:
    return bool(re.search(r"\d", text))


def prompt_for(row: dict, close: bool) -> str:
    ending = {
        "P091": "Medium wide contemporary Chinese apartment entrance in the evening, a Chinese office worker in a charcoal jacket shelters a frightened elementary-school girl beside the entry railing after a car has stopped nearby. No collision, injury or blood. Visible taped jamb, chipped curb, stacked baskets and cold dusk light.",
        "P092": "A hurried adult man in a plain grey coat leads the same Chinese school-age girl away from the apartment entrance. Camera from behind the worn gate, exactly one man and one child, faces unobscured only if side-on. Scratched rail, peeling paint and plastic stool, cold dusk light.",
        "P094": "Medium close view of a frightened school-age Chinese girl turning her face back over her shoulder. She wears a plain muted ochre sweater and the same adult in a grey coat leads her away. Scratched apartment gate, chipped brick, bicycle basket. No injury. Cold dusk and one small warm light.",
        "P097": "Lin Zhao sits beside a worn rental-room window at night, looking at a plain analog wall clock without readable numbers. Water-stained frame, scuffed stool, worn cushion and one warm table lamp. Use attached reference for Lin Zhao's identity.",
        "P101": "Smartphone on a worn window-side table suddenly casts cool light on Lin Zhao's hand. The screen contains only a small indistinct grayscale portrait thumbnail with a grey-coated man, no readable UI or text. Scratches, chipped window trim and a worn thermos, one warm practical.",
        "P104": "Close evidence view of Lin Zhao holding a smartphone showing a wordless low-contrast security-camera still of one grey-coated adult walking in a worn corridor. No injury, crime depiction, labels or numerals. Scuffed table, taped edge, worn cup.",
        "P106": "Very close side view from inside a rented room of the aged metal cylinder and horizontal handle in a closed apartment door. A faint seam of cool hallway light, chipped paint, scratches, a shoe mat at the edge. Only the lock is prominent. No person, text or digits.",
        "P111": "Close three-quarter profile of Lin Zhao seated beside the worn window at night, eyes gently closed, listening in silence. A scratched frame, scuffed sill, folded cotton cushion and one warm lamp. Use attached reference for her identity.",
        "P112": "Extreme close view of the same phone lighting up once more on a scratched bedside table. One small dark square on cool screen, no text, numbers, logos or notifications. Water-ringed tabletop, chipped lamp base and paperback. No people.",
    }
    if row["id"] in ending:
        return "\n".join((pos, cel, ending[row["id"]], "Avoid: " + neg))

    scene = next((value for key, value in SCENES.items() if key in row["chapter"]), SCENES["第一章"])
    human = "one Lin Zhao, the same 29-year-old Chinese woman from the attached reference sheet" if any(
        token in row["text"] for token in ("林昭", "她", "女人", "母亲")
    ) else "no people unless the narrated action requires Lin Zhao"
    framing = "close evidence view with the key object large and unobstructed" if close else "medium or wide deep-focus view from a doorway, subject on a third line"
    return "\n".join([
        pos,
        cel if close else "",
        f"Scene: {scene}.",
        f"Narrated beat to visualize without writing any words on screen: {row['text']}",
        f"Cast: {human}.",
        f"Composition: {framing}; 24–28mm wide-angle deep focus; foreground doorframe, railing, curtain or furniture; clear evidence prop.",
        "Use the attached character reference only for Lin Zhao identity. Draw one complete full-frame image, never the reference grid.",
        "Show exactly the action and objects implied by the beat. Keep ordinary Chinese urban details, worn surfaces, one controlled warm practical light, cold grey-blue ambient light.",
        "Do not put readable text, letters, numbers, app UI, logos, subtitles, labels or watermarks in the image. Time and phone notifications are represented by blank shapes only.",
        "Avoid: " + neg,
    ])


def render(row: dict, index: int) -> dict:
    tag = row["id"]
    target = out_dir / f"{tag}.png"
    log_path = log_dir / f"{tag}.json"
    if target.exists() and log_path.exists():
        return dict(json.loads(log_path.read_text()), start=row["start"], end=row["end"])
    close = row["visible_chars"] <= 12 or any(token in row["text"] for token in ("手机", "门锁", "屏幕", "包裹", "绿萝", "头盔", "脐橙"))
    needs_anchor = row["id"] not in {"P091", "P092", "P094", "P106", "P112"}
    reference = anchor if needs_anchor and anchor.is_file() else None
    assigned = channels[index % len(channels)]
    failures = []
    for channel in [assigned] + [item for item in channels if item["name"] != assigned["name"]]:
        name = channel["name"]
        for attempt in range(1, 3):
            with locks[name]:
                if name in unavailable_channels:
                    break
                info = api.call(channel, prompt_for(row, close), {"tag": tag}, reference, attempt)
                if info.get("http_status") in {401, 403}:
                    unavailable_channels.add(name)
                    print("CHANNEL_UNAVAILABLE", name, info["http_status"], flush=True)
            if not info.get("ok"):
                failures.append({"channel": channel["name"], "attempt": attempt, "status": info.get("http_status"), "error": info.get("error")})
                if info.get("http_status") in {401, 403}:
                    break
                continue
            source = EP / info["file"]
            info["metrics"] = api.measure(source)
            problems = api.gate(info, channel)
            if problems:
                failures.append({"channel": channel["name"], "attempt": attempt, "quality": problems})
                continue
            shutil.move(str(source), str(target))
            record = {
                "shot_id": tag,
                "paragraph_id": row["id"],
                "start": row["start"],
                "end": row["end"],
                "text": row["text"],
                "channel": channel["name"],
                "model": channel["model"],
                "policy": policy_name,
                "price_cny": channel["price_cny"],
                "reference": str(reference.relative_to(EP)) if reference else None,
                "metrics": info["metrics"],
                "size": info["dims"],
                "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
                "attempts": failures,
                "file": str(target.relative_to(EP)),
                "passed_technical_gates": True,
            }
            log_path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n")
            print("SHOT_READY", tag, channel["name"], flush=True)
            return record
    raise RuntimeError(f"Failed to render {tag}: {failures}")


def main() -> int:
    rows = json.loads((EP / "story/timeline_actual.json").read_text())["paragraphs"]
    duration = rows[-1]["end"]
    requested = set(sys.argv[1:])
    picture_plan = EP / "story/picture_plan.json"
    if not requested and picture_plan.is_file():
        pictures = json.loads(picture_plan.read_text())["paragraphs"]
        requested = {Path(row["image"]).stem for row in pictures}
    if requested:
        rows = [row for row in rows if row["id"] in requested]
        if {row["id"] for row in rows} != requested:
            raise ValueError("Requested picture IDs do not match the narration timeline")
    unavailable_channels.clear()
    records = []
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(render, row, index) for index, row in enumerate(rows)]
        for future in futures:
            try:
                records.append(future.result())
            except RuntimeError as error:
                print(error, flush=True)
    records.sort(key=lambda item: item["start"])
    manifest = {
        "policy": policy_name,
        "source": "Jianying actual voice timeline",
        "duration": duration,
        "shots": records,
        "estimated_cost_cny": round(sum(item.get("price_cny", 0) for item in records), 2),
    }
    if len(sys.argv) == 1 and len(records) == len(rows):
        (EP / "story/SHOT_PLAN_ACTUAL.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"shots": len(records), "duration": duration, "estimated_cost_cny": manifest["estimated_cost_cny"]}, ensure_ascii=False))
    return int(len(records) != len(rows))


if __name__ == "__main__":
    raise SystemExit(main())
