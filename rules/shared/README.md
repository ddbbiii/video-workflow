# 规则库入口（纯正文版）

> 通用线路交付**正文视频 + 独立 SRT**，不做片头/标题卡/字幕烧录/配音。悬疑线另交独立引入图片，按用户剪映源草稿的实际旁白和字幕时间对齐画面；正文 MP4 仍无音轨。旧规则原文在 `../video-archive/20261114-body-only/rules-obsolete/`，**默认不读**。
> 原则：不要一次读完，按当前阶段取用；冲突时用户最新指令 > `video-workflow.md` > 线路规则 > 本目录。

## 按阶段加载

| 当前在做什么 | 必读 | 按需 |
|---|---|---|
| 标题创作/改标题（任何线路） | `title.md` | 对应单集内容与事实 |
| 接单/续跑（悬疑） | `../悬疑/input-spec.md` ＋ `../../shared/workflows/悬疑/EPISODE_INPUT_TEMPLATE.md` | `../悬疑/README.md` |
| 让我推荐（选题/方案） | `recommendation.md` | 对应维护线路的选题准入 |
| 拿参考片（抖音链接/拆解） | `douyin-reference.md` | `../../shared/tools/douyin-ref/fetch_ref.py` |
| 任何生产动作 | `video-workflow.md` | — |
| 写稿/改稿 | `script-workflow.md` ＋ 本线 `narrative.md` ＋ `language-style.md`（悬疑用 `../悬疑/narrative.md`） | — |
| 旁白 lint（写稿后 / 出 SRT 前） | `script-workflow.md` §12 | `../../shared/workflows/script-qa/lint_narration.py` |
| 分镜/生图 | `image-grid-generation.md` ＋ 本线 `visual.md` | 通道 `../../shared/image-api/channel-policy.json` |
| 镜头类型配比（悬疑 / 人生体验） | `shot-composition.md`（E/M/C 22/53/25 ＋ `fact`） | `../../shared/workflows/body-only/check_shot_mix.py` |
| SRT | `srt.md` | `../../shared/workflows/subtitles/` |
| 交付 | `delivery.md` | `../../shared/workflows/body-only/check_delivery.py` |
| 评估成本 | `cost-evaluation.md` | — |
| 整理文档 | `document-organization.md` | — |
| 权限/会话边界 | `governance/session-governance.md` | — |
| 规则/资产清理 | `governance/cleanup-policy.md` | 删除前做精确引用核查与 Git checkpoint |
| 项目记忆 | `memory/project-rules.md`（索引） | `../../.codex-memory/project-rules.md` |

## 文件清单

| 文件 | 管什么 |
|---|---|
| `video-workflow.md` | 按线路执行剧本、旁白时间线、分镜、两道门禁、SRT、QA 与交付 |
| `delivery.md` | 每集两件、路径、命名、技术规格、交付门禁 |
| `srt.md` | SRT 的唯一规范：正文、0 起点、≤20 字；时间轴依线路流程 |
| `script-workflow.md` | 剧本编排（时代可理解性、悬念预算、复杂度、cue 规范、旁白语言清晰度） |
| `image-grid-generation.md` | 网格生图、逐格提示词、连续性验收 |
| `shot-composition.md` | 镜头类型 E/M/C、配比 22/53/25、进场三连、场地锚点、`fact` 与序列验收 |
| `recommendation.md` | 推荐输出规则（一次 10 条、每条一行） |
| `title.md` | 所有内容线通用标题写法：短、单一钩子、不拆成两段 |
| `douyin-reference.md` | 抖音参考片的获取、验收与合规 |
| `document-organization.md` | 文档分层、MD 拆分时机、引用规则 |
| `cost-evaluation.md` | 成本口径（只算机器时间与 token） |
| `governance/session-governance.md` | 会话职责与规则写权限 |
| `governance/cleanup-policy.md` | 旧规则、实验产物与临时文件的主动清理流程 |
| `memory/project-rules.md` | 项目级持久规则索引 |

## 优先级

1. 用户最新明确指令
2. `video-workflow.md`（最高优先级流程）
3. 线路规则（`rules/<线路>/`）
4. 通用规则（本目录）
5. 单集 `PROJECT_STATE` / 运行日志（局部覆盖，需登记）

## 修改规则

- 除非用户明确要求"持久化/写回工作流/设为长期规则"，不改本目录。
- 单集特例写进该集 `PROJECT_STATE` 或运行日志。
- 每次写回在本节记一行，只留最近 5 条。

## 最近写回

- 2026-11-29：悬疑图文线画风锚点改为 `assets/悬疑/styles/character-style-04-mask.png`，按 `04-mask` 原始提示词提炼低复杂度哑光二维人物、宽阔留白、简化面部和少量大明暗。见 `rules/悬疑/visual.md` 与角色三视图模板。

- 2026-11-30：Tripo / Meshy 建模试制方案暂停；试用资料集中存放在 `../../testing/AI-3D-modeling/README.md`，不属于悬疑线现行制作流程。

- 2026-11-28：悬疑线采用图文解说，按剪映实际旁白和字幕时段对齐静帧、轻运镜与切镜。见 [悬疑线制作形式](../悬疑/README.md#制作形式)。

- 2026-11-28：澄清悬疑片头只在独立正文 MP4/SRT 中排除，剪映编辑草稿默认用「恐怖主题」预设整合片头、正文旁白、画面与字幕；用户仅生成片头配音，草稿按 Jianying AutoEdit MCP 验收。见 `video-workflow.md` §J、`../悬疑/delivery.md`。

- 2026-11-27：悬疑线配音前按 3.6 可见字/秒估算篇幅，交接时建议男声或女声。见 `rules/悬疑/audio.md`。

