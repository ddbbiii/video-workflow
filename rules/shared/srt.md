# SRT 规范（纯正文版）

> 2026-11-14：SRT 只覆盖正文，时间轴从 0 开始，不再有片头偏移。旧字幕规范（style_r4、ASS、fontsdir、烧录、G1–G7）已归档；本文件只保留 SRT 必需的规则。

## 一、范围

- 只覆盖**正文**：第一条 `00:00:00,000` 开始，末条结束于正文最后一帧附近。
- 不含片头、引言、标题、章节名、账号名、片尾；画面里也不出现这些文字。
- 文本只取锁定稿的旁白字段 `cue`；画面提示、镜头备注、制作术语一律不进 SRT。
- 出 SRT 前必须跑 `python shared/workflows/script-qa/lint_narration.py <script.md> --json`，0 命中才继续。
- **用户提供剪映 SRT 的悬疑整合草稿例外**：源 SRT / 字幕轨是锁定输入，直接原样承载其字幕文本与相对时间；不得按通用断句规则重拆、改字或重定时。只在片头前统一添加时间偏移，独立正文 SRT 保持源时间码不变。

## 二、字数与断句

- **每条 ≤20 可见字**：汉字、数字、拉丁字母各计 1；标点、空格、省略号、破折号不计。
- 单行，不换行；纯 SRT 不锁定播放端字体，因此默认只验字数。指定渲染字体时再验宽度 ≤画幅 80%。
- 只在分句标点处拆：`。！？` → `；：` → `，、` → `—— ……`；不按字符硬切。
- 一句拆成多条时，该句起止不变，按各条可见字数占比分时，条间零空档、零重叠。
- 全部 cue 去标点按序拼接，必须与锁定正文完全一致（G1）。

## 三、时间轴

- 默认没有配音可对齐时，时间轴按线路规定的**估算语速**排：助眠 3.8 字/秒、悬疑配音前约 3.6、人生体验 4.8。
- **悬疑线实际制作流程**：用户在剪映生成旁白分段及 SRT 后，助手使用源 SRT 的字幕文本和时间制作画面与整合草稿；用户仅提供旁白而未提供 SRT 时，才按实际旁白分段生成 SRT。不得将 3.6 字/秒估算作为最终时间轴。
- 估算时间线的句间停顿默认 0.24 s，章间 0.90 s，单句最短 0.90 s；按各线 `audio.md` 取值。悬疑线按实际剪映分段，不重设用户已经生成的段间节奏。
- 与画面共用同一份 `timeline.json` / `cues.json`，保证 SRT 与镜头互相对得上。
- 估算时间线交付时注明「估算时间轴，未对真实人声校准」；悬疑线注明实际时间来源为剪映旁白分段。
- 悬疑线 SRT 必须按剪映实际分段生成；其他线路估算流程的事后对轨仍按单独委托处理。

## 四、命令

```powershell
# 1) 句子级估算时间轴（--offset 固定为 0）
python shared/workflows/subtitles/estimate_timing.py <ep>/story/script-v1.md `
  --out <ep>/subtitles/r1/sentences.srt `
  --json <ep>/subtitles/r1/sentences.json --cps 3.8

# 2) 拆到 ≤20 字
python shared/workflows/subtitles/split_srt.py <ep>/subtitles/r1/sentences.srt `
  --out <ep>/video/final/<线路>_<剧名>_正文_vN.srt `
  --cues-json <ep>/subtitles/r1/cues.json `
  --report <ep>/subtitles/r1/split_report.json

# 3) 门禁
python shared/workflows/subtitles/check_srt.py <ep>/video/final/<线路>_<剧名>_正文_vN.srt --json <ep>/qa/srt.json
```

- `check_srt.py` 退出码非 0 不得交付；`over_limit`、时间轴倒挂/重叠必须为 0。指定 `--font` 时 `over_width` 也必须为 0。
- 分句本身 >20 字且无标点：默认 FAIL，退回改稿；已锁定无法改稿时才可加 `--allow-word-split`，并在报告披露。

## 五、验收与留档

- 单集 `qa/srt_qa.md` 至少写：原始旁白段数、拆分后 cue 数、最大字数、`check_srt.py` PASS 输出、首末条时间和时间来源；估算流程补充未对真实人声校准说明。指定渲染字体时补记最大宽度。
- SRT 与正文视频同目录、同基名，均放在 `video/final/`；SRT 保持独立文件，不烧录进 MP4。
- 不生成 ASS；不做烧录；不做字体部署；不跑 ASR。
- 悬疑线依本线固定流程执行旁白对齐；其他线路用户委托对轨/烧录时，按当次委托处理，不恢复旧 style_r4 默认流程。
