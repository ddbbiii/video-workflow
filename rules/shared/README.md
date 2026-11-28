# 规则库入口（纯正文版）

> 通用线路交付**正文视频 + 独立 SRT**，不做片头/标题卡/字幕烧录/配音。悬疑线另交独立引入图片，并使用用户在剪映生成的旁白分段驱动 SRT 与画面时间线；正文 MP4 仍无音轨。旧规则原文在 `../video-archive/20261114-body-only/rules-obsolete/`，**默认不读**。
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

- 2026-11-28：澄清悬疑片头只在独立正文 MP4/SRT 中排除，剪映编辑草稿默认用「恐怖主题」预设整合片头、正文旁白、画面与字幕；用户仅生成片头配音，草稿按 Jianying AutoEdit MCP 验收。见 `video-workflow.md` §J、`../悬疑/delivery.md`。

- 2026-11-27：悬疑线由用户在剪映生成分段旁白，助手按实际分段制作正文 SRT 并对齐画面；3.6 可见字/秒只作配音前长度估算。助手只建议男/女声，不选择具体音色或音线。见 `rules/悬疑/audio.md`。

- 2026-11-27：悬疑线默认采用图文解说。用户明确指定动画时，才在指定期数或镜头启用动画。见 [悬疑线规则入口](../悬疑/README.md#制作形式)。

- 2026-11-27：悬疑人物框架收尾，唯一规范为 rules/悬疑/animation-workflow.md；固定已认可的圆手四肢、体型服装、伪人头颈和行走朝向。单人与双人样片通过；共用基础能力，镜头表演独立设计，清除被替代的试验生成物并标明旧生成器边界。
- 2026-11-23：悬疑线私人日记默认清松手寫體 2；纸面只排日期和正文，精确时刻放画面外层。见 `rules/悬疑/visual.md` §五。
