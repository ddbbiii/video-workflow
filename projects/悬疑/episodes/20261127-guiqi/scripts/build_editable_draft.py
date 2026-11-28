"""Assemble the episode as an editable Jianying draft using pyJianYingDraft."""

import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from time import time_ns
from uuid import uuid4

import pyJianYingDraft as jy

EPISODE = Path(__file__).resolve().parents[1]
NAME = "悬疑-归期｜音画对齐"
STORE = Path.home() / "Movies/JianyingPro/User Data/Projects/com.lveditor.draft"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check available footage in a temporary draft")
    args = parser.parse_args()
    plan = json.loads((EPISODE / "story/picture_plan.json").read_text())
    stills = EPISODE / "image/final"
    pictures = [(row, stills / row["image"]) for row in plan["paragraphs"]]
    missing = [row["id"] for row, image in pictures if not image.is_file()]
    if missing and not args.check:
        raise SystemExit(f"缺少画面素材（{len(missing)}）：{', '.join(missing)}")

    with TemporaryDirectory(prefix="guiqi-draft-", dir=None if args.check else STORE.parent) as scratch:
        script = jy.DraftFolder(scratch).create_draft(NAME, 1920, 1080, 30)
        script.append_tracks([jy.TrackSpec(jy.TrackType.video, "正文画面")])
        script.append_tracks([jy.TrackSpec(jy.TrackType.audio, "旁白")])
        for row, image in pictures:
            if image.is_file():
                start, end = (round(round(row[key] * 30) * 1_000_000 / 30) for key in ("start", "end"))
                script.add_segment(jy.VideoSegment(str(image), jy.Timerange(start, end - start)), "正文画面")

        duration = round(round(plan["duration"] * 30) * 1_000_000 / 30)
        voice = jy.AudioSegment(str(EPISODE / "audio/narration_master.wav"), jy.Timerange(0, duration))
        voice.add_fade("0.05s", "0.12s")
        script.add_segment(voice, "旁白")
        script.import_srt(str(EPISODE / "subtitles/actual_voice.srt"), "正文字幕")
        script.save()

        path = Path(script.save_path)
        data = json.loads(path.read_text())
        tracks = {track["name"]: track["segments"] for track in data["tracks"]}
        assert len(tracks["正文画面"]) == len(pictures) - len(missing)
        assert len(tracks["旁白"]) == 1 and len(tracks["正文字幕"]) == 169
        for track in tracks.values():
            assert all(a["target_timerange"]["start"] + a["target_timerange"]["duration"]
                       <= b["target_timerange"]["start"] for a, b in zip(track, track[1:]))
        assert len(data["materials"]["audio_fades"]) == 1
        if not args.check:
            target = STORE / NAME
            if target.exists():
                raise FileExistsError(target)
            metadata_path = path.parent / "draft_meta_info.json"
            metadata = json.loads(metadata_path.read_text())
            now = time_ns() // 1000
            metadata.update(
                draft_name=NAME, draft_id=str(uuid4()).upper(),
                draft_root_path=str(STORE), draft_fold_path=str(target),
                tm_duration=duration, tm_draft_create=now, tm_draft_modified=now,
                draft_timeline_materials_size_=sum(image.stat().st_size for _, image in pictures),
            )
            metadata_path.write_text(json.dumps(metadata, ensure_ascii=False))
            path.parent.rename(target)
            print(target)
        print({name: len(track) for name, track in tracks.items()})


if __name__ == "__main__":
    main()
