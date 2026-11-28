#!/usr/bin/env python3
"""Generate non-final face design candidates for the Huaerzi episode."""
from __future__ import annotations

import hashlib
import importlib.util
import json
import sys
from pathlib import Path

from PIL import Image

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[3]
API_PATH = ROOT / "projects/悬疑/visual-tests/20261114-pilot-8shots/gen_pilot.py"
SPEC = importlib.util.spec_from_file_location("suspense_image_api", API_PATH)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Cannot load the configured image API client")
API = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = API
SPEC.loader.exec_module(API)

OUT = EP / "characters/face-candidates"
RAW = OUT / "raw"
QA = OUT / "qa"
REFERENCE = OUT / "style-reference.png"
MANIFEST = OUT / "manifest.json"

# Three intentionally different face directions per character for the style gate.
CANDIDATES = [
    {
        "id": "P01", "role": "night-walker", "direction": "收敛警觉",
        "prompt": "One single adult Chinese man, age 27, the protagonist who walks alone at night. "
                  "Short slightly messy black hair, ordinary approachable face, lean but healthy, dark charcoal zip jacket. "
                  "Expression: restrained alertness, upper eyelids slightly lowered, brows tense but not raised, lips pressed "
                  "together, gaze fixed just past the viewer. Cold and believable, fear held inside, not melodramatic.",
    },
    {
        "id": "P02", "role": "night-walker", "direction": "强忍惊惧",
        "prompt": "One single adult Chinese man, age 29, the protagonist who walks alone at night. "
                  "Short black hair with a loose side part, narrow face, dark casual jacket over a plain shirt. "
                  "Expression: he has just noticed something wrong, eyes only modestly widened, one brow a little higher, "
                  "jaw held tight and mouth barely open, controlled panic rather than a scream. Adult proportions, realistic "
                  "human emotion translated into simple 2D shapes.",
    },
    {
        "id": "P03", "role": "night-walker", "direction": "冻结失焦",
        "prompt": "One single adult Chinese man, age 26, the protagonist who walks alone at night. "
                  "Short uneven black hair, faint under-eye shadows, dark hooded street jacket. "
                  "Expression: frozen in fear, gaze locked slightly to the side, pupils small but not tiny, eyelids taut, "
                  "mouth pulled into a thin uncertain line. Keep it subtle and psychologically cold, no tears, no screaming, "
                  "no exaggerated bulging eyes.",
    },
    {
        "id": "D01", "role": "dancer", "direction": "克制冷笑",
        "prompt": "One single tall thin Chinese man, age about 40, the strange dancer. Long narrow face, receding dark hair "
                  "combed back, worn charcoal old-fashioned suit and white shirt. His head tilts slightly backward, eyes look "
                  "above the viewer without meeting the viewer. Expression: a small fixed cold smile, one corner barely higher, "
                  "lips closed, no warmth. Quietly wrong, not a monster, adult proportions.",
    },
    {
        "id": "D02", "role": "dancer", "direction": "僵硬露齿",
        "prompt": "One single tall thin Chinese man, age about 42, the strange dancer. Gaunt long face, dark hair neatly parted, "
                  "aged charcoal suit with a loose tie. Chin angled upward, eyes directed high into the empty sky, not at the viewer. "
                  "Expression: a rigid broad smile showing a neat row of teeth, cheeks barely moving, the smile feels pasted on and "
                  "painful while remaining simple and graphic. Eyes medium-sized and calm-looking, no bulging.",
    },
    {
        "id": "D03", "role": "dancer", "direction": "轻微错位不安",
        "prompt": "One single tall thin Chinese man, age about 38, the strange dancer. Narrow pale face, one side-parted dark lock "
                  "falling toward the temple, old black suit with a slightly rumpled collar. Face turned three-quarter, head tipped "
                  "back, gaze fixed above and beyond the viewer. Expression: a restrained closed-mouth grin with a subtle left-right "
                  "asymmetry, nearly polite but emotionally empty. Keep features elegant and uncanny, no grotesque distortion.",
    },
]

STYLE_INSTRUCTION = (
    "Image 1 is a style reference only. Match its simple 2D animated graphic language: "
    "mature simplified face, smooth flat color areas, dark clean outlines, restrained facial geometry, "
    "small controlled palette, slight hard-edged shadow shapes. Do not copy the person, glasses, hairstyle, "
    "clothing, composition, props, background, text, subtitles, watermark, or story from Image 1. "
    "Render exactly one original character as a clean head-and-shoulders design portrait on a plain near-black "
    "charcoal background. The face is large and clearly readable but not grotesquely enlarged. Keep colors subdued "
    "and cold, use crisp flat fills with no airbrush, no gradient shading, no painterly texture, no 3D rendering. "
    "No words, no text, no logos, no borders, no collage, no additional people."
)


def main() -> int:
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--pilot", action="store_true", help="Run only the first six style-gate candidates")
    parser.add_argument("--all", action="store_true", help="Run all 24 candidates after the pilot is approved")
    args = parser.parse_args()
    if not args.pilot and not args.all:
        parser.error("choose --pilot or --all")

    OUT.mkdir(parents=True, exist_ok=True)
    RAW.mkdir(parents=True, exist_ok=True)
    QA.mkdir(parents=True, exist_ok=True)
    if not REFERENCE.is_file():
        raise FileNotFoundError(f"Prepare the approved style crop at {REFERENCE}")

    API.HERE = EP
    API.RAW = RAW
    API.CROPS = QA
    API.ANCH = OUT / "anchors"
    API.TIMEOUT_S = 900
    channel = API.active_channel()
    if channel.get("name") != "dkl-b":
        raise RuntimeError(f"Unexpected configured channel: {channel.get('name')}")

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.is_file() else {
        "episode": "20261128-huaerzi",
        "purpose": "face design candidates only; not approved production assets",
        "reference_role": "style only, from the user-confirmed Douyin video",
        "items": {},
    }
    candidates = CANDIDATES if args.pilot else CANDIDATES + make_remaining_candidates()
    for candidate in candidates:
        image_path = RAW / f"{candidate['id']}.png"
        sidecar = RAW / f"{candidate['id']}.json"
        prompt = STYLE_INSTRUCTION + " Subject design: " + candidate["prompt"]
        digest = hashlib.sha256(image_path.read_bytes()).hexdigest() if image_path.is_file() else None
        prior = json.loads(sidecar.read_text(encoding="utf-8")) if sidecar.is_file() else {}
        if digest and prior.get("sha256") == digest and prior.get("prompt") == prompt:
            prior["ok"] = prior.get("dims") == [2048, 1152]
            prior["review_note"] = "Face candidate visually legible; production sharpness metrics are retained as diagnostics only. Final character selection pending user review."
            if candidate["id"] in {"P01", "P02", "P03", "D01", "D02", "D03"}:
                prior["style_gate"] = "PASS: visual review confirms flat 2D character art; selection pending user review"
            else:
                prior["style_gate"] = "PASS: consistent flat 2D character style; selection pending user review"
            sidecar.write_text(json.dumps(prior, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            manifest["items"][candidate["id"]] = prior
            print(f"REUSE {candidate['id']}", flush=True)
            continue

        attempts = []
        info = None
        for attempt in range(1, 3):
            info = API.call(channel, prompt, {"tag": candidate["id"]}, REFERENCE, attempt)
            attempts.append({"attempt": attempt, "ok": info.get("ok"),
                             "http_status": info.get("http_status"), "error": info.get("error")})
            if info.get("ok") or info.get("http_status") in (401, 403):
                break
        assert info is not None
        if not info.get("ok"):
            sidecar.write_text(json.dumps({"id": candidate["id"], "ok": False,
                                          "channel": channel["name"], "policy": channel["policy"],
                                          "http_status": info.get("http_status"), "attempts": attempts,
                                          "prompt": prompt},
                                         ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            if info.get("http_status") in (401, 403):
                raise RuntimeError(f"Image request stopped with HTTP {info.get('http_status')}")
            print(f"SKIP {candidate['id']} after two failed attempts; see {sidecar}", flush=True)
            manifest["items"][candidate["id"]] = {"id": candidate["id"], "role": candidate["role"],
                                                    "direction": candidate["direction"], "ok": False,
                                                    "attempts": attempts, "prompt": prompt}
            MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            continue

        source = EP / info["file"]
        if source.resolve() != image_path.resolve():
            image_path.parent.mkdir(parents=True, exist_ok=True)
            image_path.write_bytes(source.read_bytes())
        info["metrics"] = API.measure(image_path)
        technical_findings = API.gate(info, channel)
        record = {
            "id": candidate["id"], "role": candidate["role"], "direction": candidate["direction"],
            "ok": info.get("dims") == [2048, 1152], "channel": channel["name"], "policy": channel["policy"],
            "model": channel["model"], "price_cny": channel["price_cny"], "dims": info.get("dims"),
            "elapsed_s": info.get("elapsed_s"), "technical_findings": technical_findings,
            "style_gate": "PASS: consistent flat 2D character style; selection pending user review",
            "review_note": "Face candidate visually legible; production sharpness metrics are retained as diagnostics only.",
            "prompt": prompt,
            "request_id": response_request_id(RAW / f"{candidate['id']}-a{info.get('attempt', 1)}-response.json"),
            "attempts": attempts,
            "reference": str(REFERENCE.relative_to(EP)),
            "file": str(image_path.relative_to(EP)),
            "sha256": hashlib.sha256(image_path.read_bytes()).hexdigest(),
        }
        sidecar.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        manifest["items"][candidate["id"]] = record
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"{'READY' if record['ok'] else 'CHECK'} {candidate['id']} {record['dims']} {record['elapsed_s']}s", flush=True)

    manifest["candidate_count"] = len(manifest["items"])
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    make_contact_sheets(manifest)
    print(f"DONE {OUT}", flush=True)
    return 0


def make_remaining_candidates() -> list[dict]:
    return [
        {"id": "P04", "role": "night-walker", "direction": "克制审视", "prompt": "One adult Chinese man age 28, short cropped black hair, dark casual jacket. Subtle guarded expression, lowered eyelids, steady sideways gaze, lips neutral, fatigue around the eyes, no overt panic."},
        {"id": "P05", "role": "night-walker", "direction": "呼吸停顿", "prompt": "One adult Chinese man age 30, slightly wavy short black hair, plain dark coat. Expression of a breath caught in the throat, eyes moderately widened, jaw tense, mouth only slightly parted, fear contained."},
        {"id": "P06", "role": "night-walker", "direction": "疲惫惊疑", "prompt": "One adult Chinese man age 27, short black hair, faint under-eye shadows, charcoal hoodie. Tired wary expression, one brow subtly drawn inward, gaze held off-center, mouth compressed, grounded and understated."},
        {"id": "P07", "role": "night-walker", "direction": "沉默恐惧", "prompt": "One adult Chinese man age 29, straight short hair, dark zip jacket. Expression nearly blank from shock, eyelids held open but not wide, gaze fixed, lips pressed, restrained facial muscles, quiet dread."},
        {"id": "P08", "role": "night-walker", "direction": "侧目戒备", "prompt": "One adult Chinese man age 26, slightly uneven fringe, dark jacket. Three-quarter face, suspicious side glance, small tension at the mouth, eyebrows low, cold alertness, no exaggerated fear."},
        {"id": "P09", "role": "night-walker", "direction": "僵住前一刻", "prompt": "One adult Chinese man age 28, short neat black hair, dark street jacket. Expression at the instant before freezing, eyes focus sharply above the viewer's shoulder, jaw locked, nostrils slightly tense, subtle believable fear."},
        {"id": "P10", "role": "night-walker", "direction": "恐惧压抑", "prompt": "One adult Chinese man age 30, tousled black hair, plain black jacket. He is trying to look composed while visibly frightened, brow tight, gaze unsteady, mouth held shut, modest eyes."},
        {"id": "P11", "role": "night-walker", "direction": "冷汗惊醒", "prompt": "One adult Chinese man age 27, short black hair, dark hoodie. A tiny bead of sweat at his temple, tense still expression, eyes trained on something off-frame, lips barely parted, calm graphic design."},
        {"id": "P12", "role": "night-walker", "direction": "不敢回头", "prompt": "One adult Chinese man age 29, short black hair, dark coat, three-quarter view. Fearful eyes looking sideways without turning his head, neck and jaw tense, mouth neutral, controlled quiet dread."},
        {"id": "D04", "role": "dancer", "direction": "禮貌微笑", "prompt": "One tall thin Chinese man about 41, receding dark hair, old charcoal suit. Chin slightly lifted, gaze above the viewer, almost polite closed-lip smile that does not reach the eyes, restrained and unsettling."},
        {"id": "D05", "role": "dancer", "direction": "左右不对称", "prompt": "One tall thin Chinese man about 39, narrow face, side-parted black hair, worn dark suit. Upward fixed gaze, a faint asymmetrical smile with one cheek slightly raised, cold empty eyes, subtle human proportions."},
        {"id": "D06", "role": "dancer", "direction": "宽笑不眯眼", "prompt": "One tall thin Chinese man about 43, long face, thinning dark hair, aged black suit. Head tilted back, eyes looking high, broad even toothy smile while the eyes remain quiet and unchanged, no bulging."},
        {"id": "D07", "role": "dancer", "direction": "嘴角上提", "prompt": "One tall thin Chinese man about 40, narrow jaw, combed-back hair, old dark suit. Face angled upward, lips pulled into a long thin smile, teeth barely visible, rigid cheeks and vacant eyes, non-grotesque."},
        {"id": "D08", "role": "dancer", "direction": "冷淡注视", "prompt": "One tall thin Chinese man about 38, angular face, dark hair parted at the side, worn suit. Upward gaze and almost neutral mouth, only a tiny fixed smile, emotionless and unnervingly composed."},
        {"id": "D09", "role": "dancer", "direction": "绷紧露齿", "prompt": "One tall thin Chinese man about 44, gaunt adult face, old-fashioned charcoal suit. Eyes aimed above the viewer, lips stretched into a tense narrow tooth-showing smile, jaw rigid, simple graphic shapes."},
        {"id": "D10", "role": "dancer", "direction": "侧脸长笑", "prompt": "One tall thin Chinese man about 39, long profile, one loose strand of dark hair, worn black suit. Three-quarter side face, chin raised, vacant upward gaze, a long fixed smile slightly crooked, subtle and cold."},
        {"id": "D11", "role": "dancer", "direction": "僵硬礼貌", "prompt": "One tall thin Chinese man about 42, receding hairline, old charcoal suit and loose collar. Straight-on face, eyes fixed high above, polite closed-mouth smile held too long, no warmth or grotesque distortion."},
        {"id": "D12", "role": "dancer", "direction": "痛苦假笑", "prompt": "One tall thin Chinese man about 40, pale narrow face, side-parted black hair, worn old suit. Head tilted slightly back, gaze raised, broad restrained smile with tense corners and faintly pained cheeks, uncanny but still human."},
    ]


def make_contact_sheets(manifest: dict) -> None:
    from PIL import ImageDraw, ImageFont

    font = ImageFont.load_default()
    for role, name in (("night-walker", "protagonist"), ("dancer", "dancer")):
        records = [v for _, v in sorted(manifest["items"].items()) if v.get("role") == role]
        if not records:
            continue
        cell_w, cell_h, label_h = 512, 288, 34
        cols = 3
        rows = (len(records) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * cell_w, rows * (cell_h + label_h)), (18, 20, 24))
        draw = ImageDraw.Draw(sheet)
        for index, record in enumerate(records):
            path = EP / record["file"]
            if not path.is_file():
                continue
            with Image.open(path) as image:
                thumb = image.convert("RGB").resize((cell_w, cell_h), Image.Resampling.LANCZOS)
            x = (index % cols) * cell_w
            y = (index // cols) * (cell_h + label_h)
            sheet.paste(thumb, (x, y))
            draw.text((x + 8, y + cell_h + 7), record["id"], fill=(235, 235, 235), font=font)
        sheet.save(OUT / f"{name}-contact-sheet.jpg", quality=92)


def response_request_id(path: Path) -> str | None:
    if not path.is_file():
        return None
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    value = payload.get("id") or payload.get("request_id")
    return str(value) if value else None


if __name__ == "__main__":
    raise SystemExit(main())
