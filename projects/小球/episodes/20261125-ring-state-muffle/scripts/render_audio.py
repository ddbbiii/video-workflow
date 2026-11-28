#!/usr/bin/env python3
"""Render continuous dry and ring-state-muffled music tracks from the validated trace."""
import hashlib
import json
import re
import subprocess
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, oaconvolve, sosfilt

ROOT = Path(__file__).resolve().parents[1]
TRACE_PATH = ROOT / "simulation/trace.json"
MUSIC_PATH = ROOT / "assets/music/mark-lingard-vocals-fma.mp3"
SAMPLE_RATE = 48_000
TRANSITION_SECONDS = 0.180
MUSIC_GAIN = 0.55
DJ_BPM = 121.0


def decode_loop(path: Path, duration: float) -> np.ndarray:
    result = subprocess.run(
        ["ffmpeg", "-v", "error", "-stream_loop", "-1", "-i", str(path),
         "-t", f"{duration:.9f}", "-ac", "2", "-ar", str(SAMPLE_RATE),
         "-f", "f32le", "pipe:1"],
        check=True, capture_output=True,
    )
    pcm = np.frombuffer(result.stdout, dtype="<f4")
    if len(pcm) != round(duration * SAMPLE_RATE) * 2:
        raise RuntimeError(f"Unexpected decoded sample count: {len(pcm) // 2}")
    return pcm.reshape(-1, 2).astype(np.float64)


def save_pcm16(path: Path, samples: np.ndarray) -> None:
    clipped = np.clip(samples, -1.0, 1.0)
    pcm = np.rint(clipped * 32767).astype("<i2")
    with wave.open(str(path), "wb") as target:
        target.setnchannels(2)
        target.setsampwidth(2)
        target.setframerate(SAMPLE_RATE)
        target.writeframes(pcm.tobytes())


def room_tail(signal: np.ndarray) -> np.ndarray:
    length = round(0.42 * SAMPLE_RATE)
    impulse = np.zeros((length, 2), dtype=np.float64)
    impulse[0] = 1.0
    reflections = [
        (0.019, 0.25, 1), (0.031, 0.19, 0), (0.047, 0.15, 1),
        (0.063, 0.11, 0), (0.091, 0.08, 1), (0.127, 0.06, 0),
        (0.169, 0.045, 1), (0.223, 0.032, 0), (0.291, 0.022, 1),
    ]
    for seconds, gain, channel in reflections:
        index = round(seconds * SAMPLE_RATE)
        impulse[index, channel] += gain
        impulse[index, 1 - channel] += gain * 0.35
    random = np.random.default_rng(904)
    t = np.arange(length) / SAMPLE_RATE
    diffuse = random.standard_normal((length, 2)) * (0.0016 * np.exp(-6.91 * t / 0.42)[:, None])
    diffuse[0] = 0
    diffuse_sos = butter(2, 6800, btype="lowpass", fs=SAMPLE_RATE, output="sos")
    impulse += sosfilt(diffuse_sos, diffuse, axis=0)
    reflected = oaconvolve(signal, impulse, mode="full", axes=0)[:len(signal)]
    return reflected - signal


def short_echo(signal: np.ndarray) -> np.ndarray:
    echo = np.zeros_like(signal)
    for seconds, gain, pan in [(0.072, 0.34, -0.28), (0.144, 0.20, 0.28), (0.216, 0.105, -0.12)]:
        delay = round(seconds * SAMPLE_RATE)
        echo[delay:, 0] += signal[:-delay, 0] * gain * (1.0 - max(0.0, pan))
        echo[delay:, 1] += signal[:-delay, 1] * gain * (1.0 + min(0.0, pan))
    return echo


def render_dj_rhythm(duration: float) -> tuple[np.ndarray, np.ndarray]:
    count = round(duration * SAMPLE_RATE)
    beat_samples = round(SAMPLE_RATE * 60 / DJ_BPM)
    drums = np.zeros((count, 2), dtype=np.float64)
    vocal_duck = np.ones(count, dtype=np.float64)
    rng = np.random.default_rng(121)
    snare_sos = butter(2, [700, 9000], btype="bandpass", fs=SAMPLE_RATE, output="sos")
    hat_sos = butter(2, 6500, btype="highpass", fs=SAMPLE_RATE, output="sos")

    for beat_index, start in enumerate(range(0, count, beat_samples)):
        beat_in_bar = beat_index % 4
        kick_length = min(round(0.24 * SAMPLE_RATE), count - start)
        t = np.arange(kick_length) / SAMPLE_RATE
        phase_cycles = 43 * t + 105 * (1 - np.exp(-18 * t)) / 18
        kick = (np.sin(2 * np.pi * phase_cycles) * np.exp(-t * 15)
                + 0.12 * rng.standard_normal(kick_length) * np.exp(-t * 160)) * 0.36
        drums[start:start + kick_length] += kick[:, None]

        duck_length = min(round(0.24 * SAMPLE_RATE), count - start)
        ramp = np.arange(duck_length) / max(1, duck_length - 1)
        vocal_duck[start:start + duck_length] = np.minimum(
            vocal_duck[start:start + duck_length], 0.62 + 0.38 * ramp)

        if beat_in_bar in (1, 3):
            length = min(round(0.13 * SAMPLE_RATE), count - start)
            noise = sosfilt(snare_sos, rng.standard_normal(length))
            env = (np.minimum(np.arange(length) / (0.002 * SAMPLE_RATE), 1.0)
                   * np.exp(-np.arange(length) / (0.035 * SAMPLE_RATE)))
            snare = 0.085 * noise * env
            drums[start:start + length, 0] += snare * 0.78
            drums[start:start + length, 1] += snare

    eighth_samples = beat_samples // 2
    for start in range(eighth_samples, count, eighth_samples):
        length = min(round(0.028 * SAMPLE_RATE), count - start)
        noise = sosfilt(hat_sos, rng.standard_normal(length))
        env = (np.minimum(np.arange(length) / (0.001 * SAMPLE_RATE), 1.0)
               * np.exp(-np.arange(length) / (0.009 * SAMPLE_RATE)))
        hat = 0.022 * noise * env
        drums[start:start + length, 0] += hat * 0.7
        drums[start:start + length, 1] += hat
    return drums, vocal_duck


def render_event_sfx(trace: dict, sample_count: int) -> tuple[np.ndarray, list[dict]]:
    mix = np.zeros((sample_count, 2), dtype=np.float64)
    rng = np.random.default_rng(20261124)
    cues = []
    for event in trace["events"]:
        kind = event["type"]
        if kind not in ("bounce", "pass"):
            continue
        length = 0.055 if kind == "bounce" else 0.085
        samples = round(length * SAMPLE_RATE)
        t = np.arange(samples) / SAMPLE_RATE
        attack = np.minimum(t / 0.0015, 1.0)
        release = np.minimum((length - t) / 0.012, 1.0)
        if kind == "bounce":
            phase = 2 * np.pi * (270 * t - 750 * t * t)
            noise = np.convolve(rng.standard_normal(samples), np.ones(7) / 7, mode="same")
            signal = (np.sin(phase) * np.exp(-t * 65) + 0.32 * noise * np.exp(-t * 170)) * attack * release
            gain = 0.13 + 0.15 * min(1.0, event.get("normalImpulse", 0) / 1100)
        else:
            signal = (np.sin(2 * np.pi * 1320 * t) + 0.25 * np.sin(2 * np.pi * 2640 * t)) * np.exp(-t * 45) * attack * release
            gain = 0.14
        start = round(event["time"] * SAMPLE_RATE)
        if start + samples > sample_count:
            raise RuntimeError(f"Event sound tail is truncated: {kind} at {event['time']}")
        pan = float(np.clip(event["x"] / 400, -0.65, 0.65))
        left, right = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
        mix[start:start + samples, 0] += signal * gain * left
        mix[start:start + samples, 1] += signal * gain * right
        cues.append({"type": kind, "id": event["id"], "time_seconds": event["time"],
                     "sample": start, "duration_seconds": length, "gain": gain, "pan": pan})
    peak = float(np.max(np.abs(mix)))
    mix *= 0.76 / max(peak, 1e-9)
    return mix, cues


def loudness(path: Path) -> dict:
    probe = json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_name,sample_rate,channels", "-of", "json", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout)
    decoded = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "null", "-"], capture_output=True, text=True)
    if decoded.returncode:
        raise RuntimeError(f"Full decode failed for {path}: {decoded.stderr}")
    result = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    summary = result.stderr
    integrated = re.findall(r"\bI:\s+(-?[\d.]+) LUFS", summary)
    lra = re.findall(r"\bLRA:\s+([\d.]+) LU", summary)
    peak = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", summary)
    if not (integrated and lra and peak):
        raise RuntimeError(f"Could not read loudness measurements for {path}")
    stream = probe["streams"][0]
    return {"codec": stream["codec_name"], "sample_rate": int(stream["sample_rate"]),
            "channels": int(stream["channels"]), "duration_seconds": float(probe["format"]["duration"]),
            "full_decode_passed": True, "integrated_lufs": float(integrated[-1]),
            "lra_lu": float(lra[-1]), "true_peak_dbfs": float(peak[-1])}


def build_automation(events: list[dict], sample_count: int) -> tuple[np.ndarray, list[dict]]:
    wet = np.empty(sample_count, dtype=np.float64)
    cursor = 0
    ramp_start = 0
    ramp_end = 0
    ramp_from = 1.0
    ramp_to = 1.0

    def value_at(index: int) -> float:
        if index >= ramp_end:
            return ramp_to
        if index <= ramp_start:
            return ramp_from
        return ramp_from + (ramp_to - ramp_from) * (index - ramp_start) / (ramp_end - ramp_start)

    automation = []
    pass_events = [event for event in events if event["type"] == "pass"]
    actions = []
    generation = 0
    for event in pass_events:
        index = min(sample_count, round(event["time"] * SAMPLE_RATE))
        actions.append((index, 0, "pass", event, None))
        if event["id"] < len(pass_events) - 1:
            restore = min(sample_count, index + round(TRANSITION_SECONDS * SAMPLE_RATE))
            actions.append((restore, 1, "restore", event, generation + 1))
        generation += 1

    actions.sort(key=lambda action: (action[0], action[1]))
    generation = 0
    for index, _, action_type, event, action_generation in actions:
        if action_type == "restore" and action_generation != generation:
            continue
        if index > cursor:
            positions = np.arange(cursor, index, dtype=np.float64)
            if ramp_end > ramp_start:
                wet[cursor:index] = np.where(
                    positions < ramp_end,
                    ramp_from + (ramp_to - ramp_from) * (positions - ramp_start) / (ramp_end - ramp_start),
                    ramp_to,
                )
            else:
                wet[cursor:index] = ramp_to
        current = value_at(index)
        if action_type == "pass":
            generation += 1
            target = 0.0
            label = "crossing_release"
            region_after = event["id"] + 1
            next_ring_encloses = event["id"] < len(pass_events) - 1
        else:
            target = 1.0
            label = "next_ring_enclosure"
            region_after = event["id"] + 1
            next_ring_encloses = True
        ramp_start = index
        ramp_end = min(sample_count, index + round(TRANSITION_SECONDS * SAMPLE_RATE))
        ramp_from = current
        ramp_to = target
        cursor = index
        automation.append({
            "action": label,
            "ring_id": event["id"],
            "time_seconds": index / SAMPLE_RATE,
            "sample": index,
            "region_before": event["id"],
            "region_after": region_after,
            "next_ring_encloses_ball": next_ring_encloses,
            "post_crossing_region_state": "enclosed_by_next_ring" if next_ring_encloses else "escaped_outermost_ring",
            "target": "muffled" if target else "clear",
            "target_muffle_mix": target,
            "transition_seconds": TRANSITION_SECONDS,
            "ramp_from_mix": current,
            "effective_end_seconds": ramp_end / SAMPLE_RATE,
        })

    if cursor < sample_count:
        positions = np.arange(cursor, sample_count, dtype=np.float64)
        if ramp_end > ramp_start:
            wet[cursor:] = np.where(
                positions < ramp_end,
                ramp_from + (ramp_to - ramp_from) * (positions - ramp_start) / (ramp_end - ramp_start),
                ramp_to,
            )
        else:
            wet[cursor:] = ramp_to
    return wet, automation


def main() -> None:
    trace = json.loads(TRACE_PATH.read_text())
    passes = [event for event in trace["events"] if event["type"] == "pass"]
    duration = trace["output"]["duration"]
    total = trace["config"]["total"]
    if len(passes) != total or [event["id"] for event in passes] != list(range(total)):
        raise RuntimeError(f"Expected {total} ordered pass events from the experiment trace.")

    music_path = MUSIC_PATH
    source_duration = float(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(music_path)],
        check=True, capture_output=True, text=True,
    ).stdout.strip())
    if source_duration < duration:
        raise RuntimeError("Vocal source is shorter than the complete video trace.")
    source_vocals = decode_loop(music_path, duration) * MUSIC_GAIN
    dj_drums, sidechain = render_dj_rhythm(duration)
    raw = source_vocals * sidechain[:, None]
    sos = butter(4, 950, btype="lowpass", fs=SAMPLE_RATE, output="sos")
    filtered = sosfilt(sos, raw, axis=0)
    radio_sos = butter(3, [480, 2600], btype="bandpass", fs=SAMPLE_RATE, output="sos")
    radio_filtered = sosfilt(radio_sos, raw, axis=0)
    wet_mix, automation = build_automation(trace["events"], len(raw))
    raw_room_tail = room_tail(raw * wet_mix[:, None])
    filtered_room_tail = room_tail(filtered * wet_mix[:, None])
    echo_tail = short_echo(raw * wet_mix[:, None])

    fade_in = round(0.080 * SAMPLE_RATE)
    fade_out = round(0.300 * SAMPLE_RATE)
    envelope = np.ones(len(raw), dtype=np.float64)
    envelope[:fade_in] = np.linspace(0, 1, fade_in, endpoint=True)
    envelope[-fade_out:] = np.linspace(1, 0, fade_out, endpoint=True)
    dry = (raw + dj_drums) * envelope[:, None]
    muffled = (raw * (1.0 - wet_mix[:, None]) + filtered * wet_mix[:, None] + dj_drums) * envelope[:, None]
    radio = (raw * (1.0 - wet_mix[:, None]) + radio_filtered * wet_mix[:, None] + dj_drums) * envelope[:, None]
    muffle_mix_step = float(np.max(np.abs(np.diff(wet_mix))))
    reverb = (raw + dj_drums + 0.45 * raw_room_tail) * envelope[:, None]
    muffle_reverb = (raw * (1.0 - wet_mix[:, None]) + filtered * wet_mix[:, None] + dj_drums
                     + 0.45 * filtered_room_tail) * envelope[:, None]
    echo = (raw + dj_drums + echo_tail) * envelope[:, None]

    audio_dir = ROOT / "audio"
    qa_dir = ROOT / "qa"
    audio_dir.mkdir(exist_ok=True)
    qa_dir.mkdir(exist_ok=True)
    dry_path = audio_dir / "music-full-dry.wav"
    muffled_path = audio_dir / "music-full-state-muffled.wav"
    reverb_path = audio_dir / "music-full-state-reverb.wav"
    combined_path = audio_dir / "music-full-state-muffle-reverb.wav"
    echo_path = audio_dir / "music-full-state-echo.wav"
    radio_path = audio_dir / "music-full-state-radio.wav"
    sfx_path = audio_dir / "sfx-events.wav"
    save_pcm16(dry_path, dry)
    save_pcm16(muffled_path, muffled)
    save_pcm16(reverb_path, reverb)
    save_pcm16(combined_path, muffle_reverb)
    save_pcm16(echo_path, echo)
    save_pcm16(radio_path, radio)
    sfx_mix, cues = render_event_sfx(trace, len(raw))
    save_pcm16(sfx_path, sfx_mix)

    dry_metrics = loudness(dry_path)
    level_match = {"dry": 0.0}
    state_tracks = {
        "state_muffled": (muffled, muffled_path),
        "state_reverb": (reverb, reverb_path),
        "state_muffle_reverb": (muffle_reverb, combined_path),
        "state_short_echo": (echo, echo_path),
        "state_radio_bandpass": (radio, radio_path),
    }
    for name, (samples, track_path) in state_tracks.items():
        source_lufs = loudness(track_path)["integrated_lufs"]
        gain_db = dry_metrics["integrated_lufs"] - source_lufs
        matched = samples * (10 ** (gain_db / 20))
        if float(np.max(np.abs(matched))) > 1.0:
            raise RuntimeError(f"Loudness matching would clip {name}.")
        save_pcm16(track_path, matched)
        state_tracks[name] = (matched, track_path)
        level_match[name] = gain_db

    muffled = state_tracks["state_muffled"][0]
    reverb = state_tracks["state_reverb"][0]
    muffle_reverb = state_tracks["state_muffle_reverb"][0]
    echo = state_tracks["state_short_echo"][0]
    radio = state_tracks["state_radio_bandpass"][0]

    report = {
        "source_trace": str(TRACE_PATH.relative_to(ROOT.parent.parent)),
        "source_music": str(music_path.relative_to(ROOT.parent.parent)),
        "source_music_sha256": hashlib.sha256(music_path.read_bytes()).hexdigest(),
        "source_track": "vocals by Mark Lingard, Reflections album; FMA marks Instrumental: No",
        "source_url": "https://freemusicarchive.org/music/mark-lingard/reflections-1/vocals/",
        "source_license": "Creative Commons Attribution 4.0 International (CC BY 4.0)",
        "source_duration_seconds": source_duration,
        "duration_seconds": duration,
        "sample_rate": SAMPLE_RATE,
        "channels": 2,
        "format": "PCM 16-bit WAV",
        "region_definition": "The ball starts inside the innermost ring and is muffled. Every pass begins a smooth release. When a next unpassed ring still encloses the ball, muffling is restored after the 180 ms crossing transition; after the final escape there is no enclosing next ring, so the clear state remains.",
        "initial_state": "muffled",
        "processing": {
            "dj_remix": {"bpm": DJ_BPM, "meter": "4/4", "kick": "four on the floor", "snare_beats": [2, 4], "closed_hat": "eighth notes", "vocal_sidechain_floor": 0.62, "vocal_sidechain_recovery_seconds": 0.24},
            "pass_sound_gain_linear": 0.14,
            "pass_sound_reduction_db_from_previous": round(20 * np.log10(0.14 / 0.20), 2),
            "filter": "4th-order Butterworth low-pass",
            "cutoff_hz": 950,
            "radio_bandpass_hz": [480, 2600],
            "dry_wet_crossfade_seconds": TRANSITION_SECONDS,
            "room_reverb": {"tail_seconds": 0.42, "early_reflections_ms": [19, 31, 47, 63, 91, 127, 169, 223, 291], "send_gain": 0.45},
            "short_echo": {"taps_ms": [72, 144, 216], "gains": [0.34, 0.20, 0.105]},
            "music_gain_linear": MUSIC_GAIN,
            "music_fade_in_seconds": 0.080,
            "music_fade_out_seconds": 0.300,
            "limiter_on_music_stems": False,
            "transition_trigger": "Actual pass event time from the shared physics trace; sample rounding error <= half a sample.",
            "fast_event_policy": "A new pass retargets the ongoing crossfade from its instantaneous blend value and supersedes any not-yet-started restoration from an earlier pass.",
        },
        "ring_count": total,
        "completion_time_seconds": trace["result"]["completeTime"],
        "events": automation,
        "sound_cues": cues,
        "tracks": {
            "dry": {"file": str(dry_path.relative_to(ROOT)), "sample_count": len(dry), "loudness": dry_metrics},
            "state_muffled": {"file": str(muffled_path.relative_to(ROOT)), "sample_count": len(muffled), "level_match_gain_db": level_match["state_muffled"], "loudness": loudness(muffled_path)},
            "state_reverb": {"file": str(reverb_path.relative_to(ROOT)), "sample_count": len(reverb), "level_match_gain_db": level_match["state_reverb"], "loudness": loudness(reverb_path)},
            "state_muffle_reverb": {"file": str(combined_path.relative_to(ROOT)), "sample_count": len(muffle_reverb), "level_match_gain_db": level_match["state_muffle_reverb"], "loudness": loudness(combined_path)},
            "state_short_echo": {"file": str(echo_path.relative_to(ROOT)), "sample_count": len(echo), "level_match_gain_db": level_match["state_short_echo"], "loudness": loudness(echo_path)},
            "state_radio_bandpass": {"file": str(radio_path.relative_to(ROOT)), "sample_count": len(radio), "level_match_gain_db": level_match["state_radio_bandpass"], "loudness": loudness(radio_path)},
            "event_sfx": {"file": str(sfx_path.relative_to(ROOT)), "sample_count": len(sfx_mix), "pcm_peak_dbfs": float(20 * np.log10(max(np.max(np.abs(sfx_mix)), 1e-12)))},
        },
        "qa": {
            "pass_count": sum(action["action"] == "crossing_release" for action in automation),
            "restoration_count": sum(action["action"] == "next_ring_enclosure" for action in automation),
            "superseded_restorations": total - 1 - sum(action["action"] == "next_ring_enclosure" for action in automation),
            "all_passes_ordered": [action["ring_id"] for action in automation if action["action"] == "crossing_release"] == list(range(total)),
            "pass_sfx_count": sum(cue["type"] == "pass" for cue in cues),
            "bounce_sfx_count": sum(cue["type"] == "bounce" for cue in cues),
            "automation_range": [float(wet_mix.min()), float(wet_mix.max())],
            "max_sample_quantization_error_seconds": 0.5 / SAMPLE_RATE,
            "dry_pcm_peak_dbfs": float(20 * np.log10(max(np.max(np.abs(dry)), 1e-12))),
            "muffled_pcm_peak_dbfs": float(20 * np.log10(max(np.max(np.abs(muffled)), 1e-12))),
            "no_float_clipping_before_pcm": bool(max(np.max(np.abs(dry)), np.max(np.abs(muffled)), np.max(np.abs(reverb)), np.max(np.abs(muffle_reverb)), np.max(np.abs(echo)), np.max(np.abs(radio))) <= 1.0),
            "maximum_automation_mix_change_per_sample": muffle_mix_step,
            "music_source_covers_full_trace_without_looping": source_duration >= duration,
        },
    }
    (qa_dir / "automation.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(report["qa"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
