from pathlib import Path
import argparse
import json

from make_images import EPISODE, UNAVAILABLE, call_image, save_json


CORRECTIONS = {
    "S13": (
        "Keep the same character and composition. Paint the exterior visible door frame and all green body panels "
        "true neutral black, with dark gray seats. The smartphone should show only a dark plain product photo "
        "of a keyboard, without any white interface or text. Preserve the young man on the passenger side."
    ),
    "S17": (
        "Keep the same round-headed character, pointing hand, warm night scene and bedroom. Put the abstract arena on "
        "a solid unbranded black framed widescreen computer monitor visibly attached to a short solid black stand sitting "
        "on the desk. Angle the monitor toward the character. No floating screen, hologram, glow around screen, "
        "interface overlay, text or symbols. Keep the desk and one amber gooseneck lamp."
    ),
    "S23": (
        "Preserve the exact green sports coupe, setting and amber curb light. From the outside front-quarter camera, "
        "Keep the people in their current seats. At the IMAGE RIGHT, exactly one mature plum blazer woman with "
        "gold earrings is in the seat DIRECTLY BEHIND THE STEERING WHEEL. At IMAGE LEFT, exactly one young dusty blue "
        "overshirt man is in the OTHER seat without a steering wheel in front of him, turning to speak to the woman. "
        "Their round heads and proportions remain the same. The car is parked. Remove the oval logo on the hood "
        "and any lettering on the plate. No other figure, text or logos."
    ),
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("ids", nargs="+", choices=tuple(CORRECTIONS))
    args = parser.parse_args()
    UNAVAILABLE.add("new2")
    for sid in args.ids:
        source = EPISODE / "image/final" / f"{sid}.png"
        input_path = EPISODE / "image/references" / f"{sid}-fix-input.png"
        if not input_path.exists():
            input_path.write_bytes(source.read_bytes())
        prompt = (
            "Edit the attached single 16:9 story illustration. Keep its hand-drawn painted 2D style, muted color and "
            "fully clothed round-head figures. Return a single image, no labels, logos, panels or empty borders. "
            + CORRECTIONS[sid]
        )
        call_image(f"{sid}-fix", prompt, 1, source, input_path, {"id": sid, "stage": "shot", "correction": CORRECTIONS[sid]})


if __name__ == "__main__":
    main()
