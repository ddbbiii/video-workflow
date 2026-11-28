"""Build a factual shot timeline from the approved narration and draft SRT."""
import json
import re
from pathlib import Path

EP = Path(__file__).resolve().parents[1]
SHOTS = [
    (1, "M", "沿街夜走", "夜行者沿着深夜街边回家，仍有路灯。"),
    (3, "E", "公园转角", "主观视点经过公园栅栏，转向短巷。"),
    (4, "M", "街尾预示", "远处舞者在街尾独自起舞。"),
    (6, "M", "夜走习惯", "夜行者平稳走过熟悉的夜路。"),
    (8, "C", "毫不担心", "主角放松侧头，短暂回应朋友。"),
    (10, "M", "转入短巷", "夜行者转入巷道，同一辆车与暖色路灯入画。"),
    (12, "E", "远处舞者", "舞者在对侧人行道中远景独舞。"),
    (14, "M", "有节拍的舞", "舞者低幅转体，手臂贴近身体。"),
    (16, "C", "重落脚", "鞋尖最后一步落在更近的人行道块面上。"),
    (17, "M", "距离缩短", "固定路灯与停车参照，舞者一组一组向前滑步。"),
    (18, "M", "侧身让路", "主观视点退到路缘，留出大半条人行道。"),
    (20, "E", "看清来人", "舞者继续靠近，主角开始退避。"),
    (21, "C", "眼睛朝天", "D07 肩以上近景，眼睛持续上视。"),
    (23, "C", "固定笑脸", "极近景保留僵硬笑容与露齿细节。"),
    (25, "E", "横穿道路", "主角横穿道路，舞者留在对侧，停车作为位置参照。"),
    (26, "M", "视线移开", "主观视点转向车道，舞者暂时离开画框。"),
    (27, "M", "隔街停住", "切回固定构图，舞者已在对面停住。"),
    (28, "C", "脚步停下", "舞者支撑脚落地，另一只脚保持悬停。"),
    (29, "M", "仰头不变", "两人隔街平行站立，舞者视线与笑容不变。"),
    (31, "M", "规则二画面", "静止的隔街构图为规则卡留出阅读时间。"),
    (32, "E", "边退边盯", "夜行者沿近侧后退，舞者原地不动。"),
    (33, "M", "看向前路", "主角短暂转脸查看脚下道路。"),
    (34, "E", "对面空了", "同一固定机位，原先站人的位置变空。"),
    (35, "M", "阴影蹲伏", "阴影里只露出舞者的脸和一侧肩膀。"),
    (36, "M", "已经换位", "同一构图中并列空出的对侧和近处阴影。"),
    (38, "M", "踮脚逼近", "舞者用短而低的跨步快速逼近。"),
    (40, "C", "手停半途", "夜行者伸手摸口袋，手僵在半途。"),
    (42, "E", "一辆车距离", "完整停车作为距离参照，舞者在车旁停住。"),
    (43, "C", "僵硬笑脸", "D07 大特写，笑容固定，头仍仰起。"),
    (44, "C", "呜咽", "夜行者张嘴，肩颈僵住。"),
    (46, "M", "毫无反应", "舞者保持原位，空路面隔开两人。"),
    (47, "M", "转身离开", "舞者缓慢转身，重新开始低幅华尔兹。"),
    (48, "E", "渐渐远去", "舞者沿原街道舞离，轮廓逐渐缩小。"),
    (49, "M", "远处空车道", "以路灯和车道标线交代远近，人物暂时出画。"),
    (50, "M", "停舞", "远处轮廓完全静止，留出短暂停顿。"),
    (52, "M", "轮廓折返", "同机位展示轮廓反向变大。"),
    (53, "M", "突然冲近", "舞者一次低重心跨近，距离迅速缩短。"),
    (54, "M", "转身逃跑", "夜行者回身从暗巷跑向亮处。"),
    (55, "E", "明亮主路", "主观视点掠过有车经过的明亮主路。"),
    (56, "E", "回望空巷", "固定街巷依旧，回头时没有人。"),
    (57, "C", "半年后", "夜行者站在窗内望向夜路，没有出门。"),
    (59, "C", "记住那张脸", "D07 仰头笑脸短暂重现于主角记忆。"),
    (61, "M", "夜巷余波", "夜巷无人，路灯保持微亮。"),
]


def ms(timestamp):
    h, m, s, milli = map(int, re.split(r"[:,]", timestamp))
    return ((h * 60 + m) * 60 + s) * 1000 + milli


def main():
    raw = (EP / "subtitles/actual_voice.srt").read_text().strip()
    cues = []
    for block in re.split(r"\n\s*\n", raw):
        index, timing, text = block.splitlines()
        start, end = map(ms, timing.split(" --> "))
        cues.append((int(index), start, end, text))
    shots = []
    for i, (cue_number, kind, name, fact) in enumerate(SHOTS):
        next_number = SHOTS[i + 1][0] if i + 1 < len(SHOTS) else len(cues) + 1
        portion = cues[cue_number - 1:next_number - 1]
        shots.append({
            "id": f"S{i + 1:02d}", "shot_type": kind, "scene_id": "night-walk" if cue_number < 10 else "alley",
            "has_character": cue_number not in {3, 10, 18, 26, 33, 34, 42, 46, 49, 55, 56, 61},
            "name": name, "start_ms": portion[0][1],
            "end_ms": cues[next_number - 1][1] if next_number <= len(cues) else cues[-1][2],
            "cue": "".join(cue[3] for cue in portion), "fact": fact,
        })
    (EP / "storyboard/actual_timeline.json").write_text(json.dumps(
        {"timing_source": "剪映11月28日实际正文旁白", "shots": shots},
        ensure_ascii=False, indent=2) + "\n")
    print(f"{len(shots)} shots, {shots[-1]['end_ms']} ms")


if __name__ == "__main__":
    main()
