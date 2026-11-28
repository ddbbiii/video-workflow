from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import argparse
import importlib.util
import json
import shutil
import subprocess
import sys
import tempfile


EPISODE = Path(__file__).resolve().parents[1]
ROOT = EPISODE.parents[3]
WIDTH, HEIGHT, FPS = 1920, 1080, 30
VOICE_REFERENCE_CPS = 4.6
PLAYBACK_SPEED = 1.1
STEM = "人生体验_高中毕业直接傍富婆_正文_v1"
FINAL = EPISODE / "video/final"
VIDEO = FINAL / f"{STEM}.mp4"
SRT = FINAL / f"{STEM}.srt"
CLIPS = EPISODE / "video/clips"
SPLIT_TOOL = ROOT / "shared/workflows/subtitles/split_srt.py"
MOTION_TOOL = ROOT / "shared/camera-motion/camera_motion.py"


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(".part")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    temp.replace(path)


def load_shots():
    return json.loads((EPISODE / "image/shot-plan.json").read_text())["shots"]


def timing(shots):
    subtitles = load_module("subtitles", SPLIT_TOOL)
    cursor, cues, timeline, word_splits = 0, [], [], {}
    for index, shot in enumerate(shots):
        start = cursor
        chunks, notes = subtitles.split_cue(
            {"text": shot["cue"], "start": 0, "end": 1}, 20, allow_word_split=True,
        )
        if notes:
            word_splits[shot["id"]] = notes
        for number, chunk in enumerate(chunks):
            spoken = chunk["text"]
            visible = subtitles.visible_len(spoken)
            punctuation_pause = .07 * sum(spoken.count(punctuation) for punctuation in "，、")
            punctuation_pause += .15 * sum(spoken.count(punctuation) for punctuation in "。？！")
            reading = (visible / VOICE_REFERENCE_CPS + punctuation_pause) / PLAYBACK_SPEED
            end = cursor + max(round(.9 * FPS), round(reading * FPS))
            cues.append(dict(id=shot["id"], start=cursor / FPS, end=end / FPS, text=spoken))
            cursor = end
            if number < len(chunks) - 1 or index < len(shots) - 1:
                cursor += round(.2 * FPS)
        timeline.append({**shot, "start_frame": start, "frames": cursor - start, "duration_s": (cursor - start) / FPS})

    if subtitles.normalize("".join(cue["text"] for cue in cues)) != subtitles.normalize("".join(s["cue"] for s in shots)):
        raise ValueError("字幕拼接与锁定旁白不一致")
    report = dict(voice="剪映小帅", requested_speed=PLAYBACK_SPEED, basis="以历史小帅样片作为基础语速，按 1.1 倍估时",
                  measured_current_narration=False, reference_cps=VOICE_REFERENCE_CPS,
                  estimated_cps=VOICE_REFERENCE_CPS * PLAYBACK_SPEED,
                  inter_segment_gap_s=.2, fps=FPS, frames=cursor, duration_s=cursor / FPS,
                  subtitle_count=len(cues), word_boundary_splits=word_splits)
    return cues, timeline, report


def motion_plan(shots, available_only=False):
    motion = load_module("affine_motion", MOTION_TOOL)
    planned = []
    for shot in shots:
        sid = shot["id"]
        source = EPISODE / "image/final" / f"{sid}.png"
        if not source.exists() and available_only:
            continue
        if not source.exists():
            raise FileNotFoundError(source)
        full, closer = [0, 0, 1, 1], [.045, .045, .91, .91]
        if shot["motion"] == "pan":
            start, end = [.02, .05, .90, .90], [.08, .05, .90, .90]
            if int(sid[1:]) % 2:
                start, end = end, start
            safe = [.08, .05, .84, .90]
        else:
            start, end = (closer, full) if shot["motion"] == "pull" else (full, closer)
            safe = closer
        planned.append({**shot, "source": str(source), "source_sha256": motion.digest(source),
                        "start_view": start, "end_view": end, "required_regions": [safe],
                        "curve": {"type": "ramped_linear", "ramp_s": .65}})
    if planned:
        path = EPISODE / "video" / ("available-motion-plan.json" if available_only else "motion-plan.json")
        write_json(path, dict(schema_version=1, backend="affine", transition_s=0,
                              output=dict(width=WIDTH, height=HEIGHT, fps=FPS), shots=planned))
        subprocess.run([sys.executable, str(MOTION_TOOL.with_name("validate_plan.py")), str(path)], check=True)
        return motion, motion.load_plan(path)["shots"]
    return motion, []


def render_shot(motion, shot):
    sid = shot["id"]
    output = CLIPS / f"{sid}.mp4"
    record = output.with_suffix(".json")
    signature = {key: shot[key] for key in ("id", "frames", "source_sha256", "start_view", "end_view", "curve")}
    if output.exists() and record.exists() and json.loads(record.read_text())["inputs"] == signature:
        return output

    count = shot["frames"]
    with tempfile.TemporaryDirectory(prefix=f"{sid}-", dir=CLIPS) as temp:
        high_rate = Path(temp) / "motion.mp4"
        downsampled = Path(temp) / "shot.mp4"
        frame_rate = FPS * 2
        high_rate_shot = {**shot, "frames": 2 * count, "span_s": (2 * count - 1) / frame_rate}
        matrices, _ = motion.render_affine(high_rate_shot, high_rate, dict(width=WIDTH, height=HEIGHT, fps=frame_rate))
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", str(high_rate), "-vf", f"fps={FPS}", "-frames:v", str(count),
            "-an", "-sn", "-c:v", "libx264", "-preset", "fast", "-threads", "3", "-crf", "18",
            "-pix_fmt", "yuv420p", str(downsampled),
        ], check=True)
        stream = motion.probe(downsampled)["streams"][0]
        if int(stream["nb_frames"]) != count:
            raise ValueError(f"{sid} 帧数错误")
        downsampled.replace(output)
    write_json(record, dict(inputs=signature, matrix_start=matrices[0], matrix_end=matrices[-1],
                            render_fps=frame_rate, sha256=motion.digest(output)))
    print(f"{sid} 编码完成", flush=True)
    return output


def assemble(motion, clips, cues, shots, report):
    subtitles = load_module("subtitles", SPLIT_TOOL)
    timeline = EPISODE / "video/timeline.json"
    write_json(timeline, {**report, "shots": shots})
    subprocess.run([
        sys.executable, str(ROOT / "shared/workflows/script-qa/lint_narration.py"),
        str(EPISODE / "story/script-v1-locked.md"), str(timeline), "--json",
        str(EPISODE / "qa/narration-final.json"),
    ], check=True)
    FINAL.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="assembly-", dir=CLIPS) as temp:
        folder = Path(temp)
        concat = folder / "concat.txt"
        concat.write_text("ffconcat version 1.0\n" + "".join(
            f"file '{path}'\nduration {shot['frames'] / FPS:.9f}\n"
            for path, shot in zip(clips, shots, strict=True)
        ))
        candidate = folder / VIDEO.name
        caption = folder / SRT.name
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(concat),
            "-map", "0:v:0", "-c", "copy", "-an", "-sn", "-movflags", "+faststart", str(candidate),
        ], check=True)
        stream = motion.probe(candidate)["streams"][0]
        if int(stream["nb_frames"]) != report["frames"]:
            raise RuntimeError("合成视频帧数与共用时间轴不一致")
        subtitles.write_srt(cues, caption)
        checked = subprocess.run([
            sys.executable, str(ROOT / "shared/workflows/subtitles/check_srt.py"), str(caption), "--json",
        ], check=True, capture_output=True, text=True)
        (EPISODE / "qa/srt.json").write_text(checked.stdout)
        subprocess.run([
            sys.executable, str(ROOT / "shared/workflows/body-only/check_delivery.py"),
            "--video", str(candidate), "--srt", str(caption), "--json", str(EPISODE / "qa/delivery.json"),
        ], check=True)
        candidate.replace(VIDEO)
        caption.replace(SRT)
    write_json(EPISODE / "qa/timing.json", report)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("timing", "available", "final"))
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args()
    cues, shots, report = timing(load_shots())
    if args.mode == "timing":
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return
    free = shutil.disk_usage(EPISODE).free
    if free < 12 * 1024 ** 3:
        raise OSError("编码目标盘至少需要 12 GiB 可用空间")
    CLIPS.mkdir(parents=True, exist_ok=True)
    motion, selected = motion_plan(shots, available_only=args.mode == "available")
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        clips = list(pool.map(lambda shot: render_shot(motion, shot), selected))
    if args.mode == "final":
        assemble(motion, clips, cues, selected, report)


if __name__ == "__main__":
    main()
