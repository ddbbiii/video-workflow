from pathlib import Path
import argparse
import json

from PIL import Image, ImageOps, ImageStat

from make_images import (
    EPISODE, CHARACTERS, REUSABLE_PLATES, STYLE, UNAVAILABLE, call_image, make_shot, save_json,
)


GRID = (
    " Output exactly a clean 2 by 2 storyboard image in a 16:9 canvas. Each of the four equal-size cells is "
    "its own full-bleed independent 16:9 illustration. Use perfectly straight boundaries at exactly 50% of "
    "width and height. No grid lines, margins, gaps, bevels, frames, text, numbering, montage blending, "
    "diagonal boundaries, or objects crossing between cells. Where subjects repeat preserve their identity "
    "and current wardrobe, while following each scene's distinct framing, lighting, and physical facts. "
)
POSITIONS = ("TOP LEFT", "TOP RIGHT", "BOTTOM LEFT", "BOTTOM RIGHT")
GROUPS = (
    ("backgrounds-a", ("S12", "S13", "S14", "S16")),
    ("backgrounds-b", ("S23", "S25", "S28", "S29")),
    ("backgrounds-c", ("S31", "S32", "S33", "S39")),
    ("graduation", ("S10", "S12", "S13", "S14")),
    ("first-days", ("S11", "S15", "S16", "S18")),
    ("two-people", ("S22", "S23", "S25", "S27")),
    ("daily-life", ("S28", "S29", "S30", "S31")),
    ("gaming-friends", ("S32", "S33", "S34", "S35")),
    ("last-scenes", ("S36", "S37", "S38", "S39")),
)


def shot_assets(row):
    sid = row["id"]
    plate = EPISODE / "image/backgrounds" / f"{sid}.png"
    reused = REUSABLE_PLATES.get(sid, "")
    if not plate.exists() and reused:
        plate = EPISODE / "image" / reused
    if not plate.exists() and row["id"] == "S18":
        plate = EPISODE / "image/backgrounds/S16.png"
    if not plate.exists() and row["id"] == "S38":
        plate = EPISODE / "image/backgrounds/S14.png"
    return plate, row["character_ids"]


def grid_reference(rows, name):
    reference = Image.new("RGB", (1600, 1000), "#bfbdb6")
    for index, row in enumerate(rows):
        plate, actors = shot_assets(row)
        x, y = (index % 2) * 800, (index // 2) * 500
        if not actors:
            continue
        if not plate.exists():
            raise FileNotFoundError(plate)
        with Image.open(plate) as image:
            location = ImageOps.contain(image.convert("RGB"), (500, 435))
            reference.paste(location, (x + 10 + (500 - location.width) // 2, y + 20))
        for actor_index, actor in enumerate(actors):
            with Image.open(EPISODE / "image/anchors-compact" / f"{actor}.png") as raw:
                w, h = raw.size
                portrait = raw.crop((w // 2 - h // 3, 0, w // 2 + h // 3, h))
                if row["scene_id"] == "wedding":
                    portrait = portrait.crop((0, 0, portrait.width, round(portrait.height * .38)))
                panel = ImageOps.contain(portrait, (265 // len(actors), 390))
                reference.paste(panel, (x + 515 + actor_index * (270 // len(actors)), y + 15))
    path = EPISODE / "image/references" / f"grid-{name}.jpg"
    path.parent.mkdir(exist_ok=True)
    reference.save(path, quality=92)
    return path


def make_grid(name, rows, locations, plates):
    tag = f"grid-{name}"
    group = EPISODE / "image/grids"
    group.mkdir(exist_ok=True)
    output = group / f"{tag}.png"
    descriptions = []
    for position, row in zip(POSITIONS, rows, strict=True):
        location = locations[row["scene_id"]]
        scene = f"{location['anchors']}. Light: {location['light']}. "
        if plates:
            scene += row["plate"] + " Completely empty of people, heads and body parts."
        else:
            roles = row["character_ids"]
            wardrobe = " ".join(CHARACTERS[role] for role in roles)
            if row["scene_id"] == "wedding":
                wardrobe = "Groom in tailored dusty-blue wedding suit and ivory shirt."
            scene += row["visual"] + " " + wardrobe
            if not roles:
                scene += " No people, heads or body parts."
        descriptions.append(f"{position}: {scene}")

    prompt = STYLE + GRID
    if not plates:
        prompt += (
            " Reference is also a 2x2 layout and each position corresponds to the same position in the output. "
            "Left part of an input cell shows the location, small cut-outs to its right show character IDs only. "
            "Do not reproduce those cut-outs, poses or the reference layout within any output cell. "
            "Where an input cell is blank, draw from its description. "
        )
    reference = None if plates else grid_reference(rows, name)
    raw = call_image(tag, prompt + "\n".join(descriptions), 1, output, reference,
                     {"stage": "background-grid" if plates else "shot-grid",
                      "positions": dict(zip(POSITIONS, [row["id"] for row in rows]))})
    entries = []
    with Image.open(raw) as sheet:
        cell_width, cell_height = sheet.width // 2, sheet.height // 2
        for index, row in enumerate(rows):
            col, line = index % 2, index // 2
            shot = row["id"]
            folder = EPISODE / "image" / ("backgrounds" if plates else "final")
            dst = folder / f"{shot}.png"
            border = 7
            bounds = (col * cell_width + border, line * cell_height + border,
                      (col + 1) * cell_width - border, (line + 1) * cell_height - border)
            still = sheet.crop(bounds).convert("RGB")
            if ImageStat.Stat(still.convert("L")).stddev[0] < 18:
                raise ValueError(f"{tag} {shot} 格子亮度差太低")
            if not dst.exists():
                folder.mkdir(exist_ok=True)
                final_size = (1920, 1080) if not plates else (1024, 576)
                temp = dst.with_suffix(".part")
                ImageOps.fit(still, final_size, method=Image.Resampling.LANCZOS).save(temp, format="PNG")
                temp.replace(dst)
            entries.append(dict(id=shot, bounds=bounds, position=POSITIONS[index], source=str(raw.relative_to(EPISODE)),
                                output=str(dst.relative_to(EPISODE)), native_cell_size=list(still.size),
                                visual_review="待目检", description=descriptions[index]))
    save_json(group / f"{tag}.json", {"grid": "2x2", "cells": entries,
                                      "reference": str(reference.relative_to(EPISODE)) if reference else None})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["grid", "singles"])
    parser.add_argument("ids", nargs="*")
    args = parser.parse_args()
    UNAVAILABLE.add("new2")
    shots = {row["id"]: row for row in json.loads((EPISODE / "image/shot-plan.json").read_text())["shots"]}
    locations = json.loads((EPISODE / "image/color-plan.json").read_text())["locations"]
    if args.mode == "singles":
        for shot in args.ids:
            try:
                make_shot(shots[shot], 1, locations)
            except RuntimeError as error:
                print(error, flush=True)
        return
    for name, ids in GROUPS:
        if not args.ids or name in args.ids:
            try:
                make_grid(name, [shots[sid] for sid in ids], locations, name.startswith("backgrounds-"))
            except (ValueError, OSError, RuntimeError) as error:
                print(f"{name}: {error}", flush=True)


if __name__ == "__main__":
    main()
