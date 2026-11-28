"""Prepare the echo story's two photographic plates."""

import math
import struct
import wave
from pathlib import Path

from generate_scene import ROOT, ensure_image

NEWSPAPER = (
    "Photorealistic macro documentary photograph, 1994 Chinese local newspaper lying skewed across "
    "a worn dark wood desk. Paper fills the central 4:3 crop. Design the newspaper scene for a 16:9 "
    "source with generous 18 percent margins left and right around all essential words and graphics. "
    "Faded gray-beige paper, matte pulp fibers, one deep crease below the headline, a curled corner "
    "casting a crisp small contact shadow, natural soft sidelight, slightly imperfect black letterpress. "
    "At top small masthead exactly ‘北岸晚报’. The ONLY large headline, legible in Songti, exactly ‘旧地图上有条怪路’. "
    "Use no other large text. Small indistinct body columns on the left. On the right a moderately "
    "large antique top-down survey map printed into the newsprint, a narrow river between rock ridges, "
    "simple contour lines and a conspicuous red bent dashed line across the river, two small dots "
    "on opposite banks. The red dashes are thick enough to read in a small video preview. The map has "
    "no legible labels. Well exposed headline, restrained gray ocher tones, no hands, no logos, no "
    "graphics floating above the paper, no other large text, no yellow filter. An authentic physical clipping."
)

FERRY = (
    "A believable fictional Chinese mountain ferry crossing photographed with a 1990s consumer camcorder, "
    "late afternoon overcast, soft archival footage quality. Seen from a low handheld camera on the "
    "downstream muddy riverbank. On the LEFT third, at moderate distance, an abandoned rough timber "
    "ferry landing and distinct weathered upright timber frame with a small bronze bell hanging from "
    "its horizontal crossbeam. The bell and upright read as one clear subject and sit within center 4:3, "
    "near x=40% in the landscape source. On the far RIGHT behind it, a broad pale rough rock-cut road "
    "bench cuts horizontally into the rocky wall above dark water, a scar where a projecting rock face "
    "was cut back. Narrow slow river curves left out of view, green scrub and blue gray mountains. "
    "No people, no boat, no text, no overlays, no dramatic storm, no staged cinematic lighting. "
    "Restrained cool greens, slate grays and cold brown wood, modest contrast, irregular framing and "
    "a little foreground reed occlusion. Expose for detail on the bell. Landscape with room to reframe."
)

SAMPLE_RATE = 44100


def bell_strike(seconds: float, decay: float) -> float:
    if seconds < 0:
        return 0
    attack = min(1, seconds / 0.004)
    partials = (
        (433, 0.52, 5.7),
        (754, 0.31, 8.2),
        (1138, 0.18, 10.4),
        (1719, 0.14, 16.1),
        (2546, 0.10, 24.6),
    )
    return attack * sum(
        level * math.exp(-seconds * rate * decay) * math.sin(math.tau * frequency * seconds)
        for frequency, level, rate in partials
    )


def write_bell(path: Path, strikes: tuple[tuple[float, float, float], ...]) -> None:
    if path.exists():
        return
    length = math.ceil((strikes[-1][0] + 1.55) * SAMPLE_RATE)
    with wave.open(str(path), "wb") as sound:
        sound.setparams((1, 2, SAMPLE_RATE, 0, "NONE", "not compressed"))
        frames = bytearray()
        for sample_index in range(length):
            time = sample_index / SAMPLE_RATE
            amplitude = sum(volume * bell_strike(time - onset, decay) for onset, volume, decay in strikes)
            frames.extend(struct.pack("<h", round(32767 * amplitude)))
        sound.writeframes(frames)


if __name__ == "__main__":
    ensure_image(ROOT / "public" / "echo-newspaper.png", NEWSPAPER)
    ensure_image(ROOT / "public" / "echo-ferry.png", FERRY)
    write_bell(ROOT / "public" / "echo-double.wav", ((0.50, 0.64, 1.0), (1.42, 0.37, 1.18)))
    write_bell(ROOT / "public" / "echo-single.wav", ((0.08, 0.70, 1.0),))
