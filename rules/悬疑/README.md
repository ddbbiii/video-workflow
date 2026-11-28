# 悬疑线规则 · 入口

> 本目录是悬疑线路规则的唯一真源。线路涵盖悬疑恐怖与悬疑推理。
> 设计原则：**只写本线特有的东西**；仍需复用的历史技术约定明确指向归档真源，不写空话。

## 继承与处置矩阵

| 环节 | 来源 | 本线处置 |
|---|---|---|
| 流程与门禁 | `rules/shared/video-workflow.md` | **直接继承**：剧本锁定 → 分镜 → 动态 → 门禁 1/2 → SRT → QA → 交付 |
| SRT | `rules/shared/srt.md` | **直接复用格式与字数规则**：每条 ≤20 字、0 起点；时间使用剪映实际旁白分段 |
| 交付 | `rules/shared/delivery.md` | **本线覆盖**：引入图片 + 正文视频 + 正文 SRT，见 `delivery.md`；技术 QA 复用共享规则 |
| 像素 QA | `rules/shared/delivery.md` §四 | **照跑**；白边门禁不适用 |
| 三镜法、运镜白名单、生图约定、manifest | `../shared/visual-production-tech-legacy.md` | **复用 + 加工**；加工项见 `visual.md` §五 |
| 静帧推拉 / 平移 | `shared/camera-motion/camera_motion.py` | **直接复用**：浮点亚像素逐帧仿射；禁止 ffmpeg `zoompan` |
| GPT 生图管线 | `shared/image-api/channel-policy.json` ＋`visual.md` §二 | **只走 GPT 图片 API**；本地文生图禁用 |
| 角色一致性 / 三视图 / 弱复用 | —— | **本线自定**：`visual.md` §六（2×2 拼版精简档、主角弱复用、`CHARACTER_LOCK.md`） |
| 配音与时间线 | `audio.md` | 助手不生成配音、不询问具体音色/音线；用户在剪映生成旁白分段，最终 SRT 与镜头时间线按实际分段对齐；3.6 字/秒仅作配音前字数估算 |
| 剧本编排最高规则 | `rules/shared/script-workflow.md` | **继承**（线路无关） |
| 文档组织、成本口径 | `rules/shared/` | **直接复用** |

## 本线定义的五件事

1. 选题来源与授权状态（`input-spec.md`）、素材准入、质量评分与叙述视角（`story-selection.md`）；
2. 悬疑叙事结构与时长换算（`narrative.md`）；
3. 画面风格块与破败/构图口径（`visual.md` §二–§四）、可读性恐怖与证据（§五）、人物三视图/弱复用（§六）；
4. 语速（`audio.md`）；
5. 账号与单集时长目标（`production.md`）。

## 制作形式

- 每期开始时，必须由用户明确选择**图文解说**或 **MOHO 人物动画**。图文解说以旁白、字幕和静帧讲述，画面可按分镜做推拉、平移和切换。MOHO 人物动画按 [`animation-workflow.md`](animation-workflow.md) 执行，角色动作与表情可由 Moho 制作并接入镜头合成。
- 如果用户尚未确定制作形式，必须先询问本期采用图文还是 MOHO 人物动画，并暂停该期的视觉制作与资产制作。不得自行选定，也不得因上一期采用某种形式就默认延续。

## 线路定位

- 统一称为**悬疑线**，涵盖悬疑恐怖、悬疑推理与社会派犯罪悬疑。
- 不要求每期包含恐怖元素。恐怖类须让具体异常或威胁推动主线；推理类须以可追溯线索、调查验证和因果揭示推动主线，不能靠结尾空降真凶或自白代替破案。
- 结尾情绪不设恐怖限制，可以温情收尾；温情主题须符合中国本土文化与生活经验，不直接采用外国素材主题，详见 `ending.md`。
- 恐怖表达不等于血腥或跳吓；遵守 `narrative.md` 的禁用项，以异常、压迫、身体/空间威胁及后果建立恐惧。

## 加载顺序

标题创作或改标题时，所有线路统一读取 `../shared/title.md`。

0. 选素材时读 `story-selection.md`；新单/续跑再读 `input-spec.md` §0，用 `../../shared/workflows/悬疑/EPISODE_INPUT_TEMPLATE.md` 填单；
1. 全局流程：`../shared/video-workflow.md`；
2. 剧本：`../shared/script-workflow.md` + 本目录 `narrative.md`；
3. 按阶段：`visual.md`（先取 §二 风格块、判主角契合度、锁 2×2 三视图与 `CHARACTER_LOCK.md`，之后才批量生图）、`audio.md`（只取语速）；
4. 引入文案与画面先读 `../shared/intro.md`（一般1～2画面、默认共两短段，开头强化吸引力）；交付范围先读本目录 `delivery.md`（三类交付物；引入不做字幕），再复用共享正文技术门禁；
5. 镜头配比与构图：`../shared/shot-composition.md`（E/M/C = 22/53/25、进场三连、场地锚点、**§五 构图语法与序列验收**、**§六 `fact` 字段**），本线默认档位见 `visual.md` §4.1.1；门禁 `shared/workflows/body-only/check_shot_mix.py --require-fact`；
6. 执行件：推拉 `shared/camera-motion/`；生图只走 `shared/image-api/`；SRT `shared/workflows/subtitles/`。

## 边界

- 本目录不复制历史视觉技术约定，需要细节时回到归档真源。
- 冲突裁决：用户最新指令 > `video-workflow.md` > 本目录 > `rules/shared/` > 单集 `PROJECT_STATE`。
- 单集特例写进该集 `PROJECT_STATE`。
- 修改本目录需用户明确要求，改动记入 `rules/shared/README.md` 的"最近写回"。

## 明确不做的

- 引入图片独立交付，不拼入独立正文 MP4、不制作引入 SRT；正文 MP4 第一帧即正文。用户确认片头后，编辑草稿按共享工作流 §J 使用「恐怖主题」预设整合，不影响独立正文 MP4/SRT 规格。
- 独立正文 MP4 不含音频、不烧录字幕、不落成品库、不写卡、不登记。剪映整合草稿可按共享工作流 §J 承载用户已生成的正文旁白，并由用户生成片头配音。
- 不做封面、发布文案。
- 不用本地文生图（ComfyUI / Qwen-Image / Z-Image / 内置 Codex）。
- 不靠事后门禁纠风格：风格由 §二 风格块、§三 破败词表、§四 构图约束在提示词阶段锁死。
