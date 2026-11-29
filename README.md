# 视频工作区

整个工作区采用 `projects/`、`assets/`、`rules/` 分层布局，目录真源：`indexes/DIRECTORY_STRUCTURE.md`。

本文和维护文档中的仓库内路径均相对于仓库根目录；除非特别说明，不写入本机盘符或用户目录。

新机器交接（48 GB Apple Silicon Mac）：[`indexes/MAC_HANDOFF.md`](indexes/MAC_HANDOFF.md)。

- `projects/对应线路/`：项目、单集、草稿、日志、归档。
- `assets/对应线路/`：可复用角色、场景和道具。
- `rules/对应线路/`：线路规则；`rules/shared/`：全局规则。
- `shared/`：工具、工作流、运行时、GPU 队列、交换与工作目录。
- `indexes/`：线路、文档、资产索引。
- `todos/`：全部线路和共用事项的统一待办入口。
- `testing/`：第三方技术站的试用记录、测试方案和验收规则，入口见 [`testing/README.md`](testing/README.md)。

## 交付口径（2026-11-14 起）

**通用线路每集交正文视频 + 同基名 SRT。** 悬疑线另交独立引入图片，具体见该线路规则。

悬疑线单独覆盖为三类：**引入图片 + 正文视频 + 正文字幕**，引入不做字幕、不拼入正文视频，见 [`rules/悬疑/delivery.md`](rules/悬疑/delivery.md)。其他线路沿用以下默认规则。

- 视频：`projects/<线路>/episodes/<集>/video/final/<线路>_<中文剧名>_正文_vN.mp4`，只含完整正文画面，无片头、无标题、无文字层、无音轨、无字幕流。
- SRT：与正文视频同目录、同基名，覆盖正文、`00:00:00,000` 起、每条 ≤20 字。时间轴按线路规则处理，悬疑线按用户在剪映生成的实际旁白分段对齐。
- 助手不制作或混入配音、BGM，不烧录字幕。悬疑线由用户提供剪映旁白分段，助手负责独立 SRT、正文画面和视频。
- 不落成品库、不写成品卡、不登记索引。
- 规则见 [`rules/shared/delivery.md`](rules/shared/delivery.md)、[`rules/shared/srt.md`](rules/shared/srt.md)；流程见 [`rules/shared/video-workflow.md`](rules/shared/video-workflow.md)。

当前维护线路为悬疑、小球、人生体验、萌宠。新设的 [猎奇讲解线](projects/猎奇讲解/README.md) 已保留 Remotion 技术样片，等用户提供新选题。各线状态见 [线路索引](indexes/LINE_INDEX.md)。退役线路（助眠解说、原「猎奇」、音乐线、抖音特效）与外卖之谜、potato-grow-test 已归档到 `shared/archive/`，不再维护。

历史规则、旧片头/TTS/烧录工具链归档在仓库旁：`../video-archive/20261114-body-only/`。默认不读，只有用户点名才恢复。

根目录规范包含 `projects/`、`assets/`、`rules/`、`indexes/`、`shared/`、`todos/`、`testing/` 和本文件。完整职责见 `indexes/DIRECTORY_STRUCTURE.md`。
