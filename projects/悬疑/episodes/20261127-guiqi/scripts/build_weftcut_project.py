"""Build the editable WeftCut timeline from the episode's timed shots."""

import argparse
import asyncio
import json
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

EPISODE = Path(__file__).resolve().parents[1]
PROJECT = EPISODE / "video/归期｜音画对齐"
CLI = Path.home() / "Applications/WeftCut.app/Contents/Resources/cli/weftcut"


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--available", action="store_true")
    args = parser.parse_args()
    plan = json.loads((EPISODE / "story/picture_plan.json").read_text())
    shots = [(row, EPISODE / "image/final" / row["image"]) for row in plan["paragraphs"]]
    if args.available:
        shots = [(row, path) for row, path in shots if path.is_file()]
    stills = [path for _, path in shots]
    narration = EPISODE / "audio/narration_master.wav"
    subtitles = EPISODE / "subtitles/actual_voice.srt"
    paths = [*stills, narration, subtitles]
    missing = [path.name for path in paths if not path.is_file()]
    if missing:
        raise FileNotFoundError(", ".join(missing))

    async with stdio_client(StdioServerParameters(command=str(CLI), args=["mcp"])) as (reader, writer):
        async with ClientSession(reader, writer) as session:
            await session.initialize()

            async def call(tool_name, **args):
                response = await session.call_tool(tool_name, args)
                if response.isError:
                    raise RuntimeError(f"{tool_name}: {response.content[0].text}")
                return response.structuredContent or json.loads(response.content[0].text)

            active = (await call("read_project", view="session")).get("project") or {}
            if active.get("dir") != str(PROJECT):
                if PROJECT.exists():
                    await call("open_project", path=str(PROJECT))
                else:
                    await call("create_project", name=PROJECT.name, parent_folder=str(PROJECT.parent),
                               width=1920, height=1080, fps={"num": 30, "den": 1})
            tracks = await call("read_project", view="tracks")
            pictures = next(track for track in tracks if track["role"] == "BRoll")
            picture_track = pictures["track_id"]
            placed = {layer["label"] for layer in pictures["layers"]}
            audio_placed = any(layer.get("label") == "旁白" for track in tracks for layer in track["layers"])
            captions_placed = any(layer["kind"] == "Text" for track in tracks for layer in track["layers"])
            await call("begin_agent_session", reason="归期正文音画对齐", lock=False)
            try:
                unique_paths = list(dict.fromkeys(paths))
                by_path = {}
                for position in range(0, len(unique_paths), 50):
                    batch = unique_paths[position:position + 50]
                    imported = (await call("import_media", paths=list(map(str, batch))))["media"]
                    by_path.update(zip(batch, imported, strict=True))
                records = [by_path[path] for path in paths]
                media_ids = [item.get("id") or item["media_id"] for item in records]
                layers = [
                    {
                        "track_id": picture_track,
                        "label": row["id"],
                        "t_start_us": round(row["start"] * 1_000_000),
                        "t_end_us": round(row["end"] * 1_000_000),
                        "content": {"kind": "image", "media_id": media_id},
                        "transform": {"scale": 1080 / 1152},
                    }
                    for (row, _), media_id in zip(shots, media_ids)
                ]
                for layer, record in zip(layers, records):
                    width, height = record.get("width"), record.get("height")
                    if width and height:
                        layer["transform"]["scale"] = max(1920 / width, 1080 / height)
                layers = [layer for layer in layers if layer["label"] not in placed]
                for position in range(0, len(layers), 50):
                    await call("add_layers", layers=layers[position:position + 50])
                if not audio_placed:
                    await call("add_layers", layers=[{
                        "label": "旁白",
                        "t_start_us": 0,
                        "t_end_us": round(round(plan["duration"] * 30) * 1_000_000 / 30),
                        "content": {"kind": "audio", "media_id": media_ids[-2],
                                    "src_in_us": 0, "role": "voiceover"},
                    }])
                if not captions_placed:
                    await call("apply_subtitles", media_id=media_ids[-1], t_start_us=0)
                tracks = await call("read_project", view="tracks")
                pictures = next(track["layers"] for track in tracks if track["track_id"] == picture_track)
                pictures.sort(key=lambda layer: layer["t_start_us"])
                if not args.available and (len(pictures) != len(stills) or any(
                    left["t_end_us"] != right["t_start_us"] for left, right in zip(pictures, pictures[1:])
                )):
                    raise ValueError("WeftCut picture timeline is incomplete")
                audit = await call("check_composition")
                (EPISODE / "qa/weftcut_composition.json").write_text(
                    json.dumps(audit, ensure_ascii=False, indent=2) + "\n"
                )
                print({track["role"]: len(track["layers"]) for track in tracks}, flush=True)
                print(audit.get("counts"), flush=True)
            finally:
                await call("end_agent_session")


if __name__ == "__main__":
    asyncio.run(main())
