# Workspace Instructions

## 后台检索

- 只有找故事或视频素材时优先用知乎。技术、工具、代码及其他任务按资料类型选择来源，不优先使用知乎 Search；找开源代码优先查 GitHub 仓库、源码和官方文档。
- 检索和读取网页素材默认在后台完成，不切换、打开或操作用户的前台浏览器窗口，以免影响其他工作。
- 后台渠道无法读取某网站时，换用其他后台来源或说明具体限制；只有用户明确要求展示网页时才使用前台浏览器。

## Image Generation

- For image generation, use the configured image-generation API key and the project's supported CLI/API workflow directly. Do not require the user to approve switching away from a built-in image-generation tool.
- Do not print, log, or expose API keys or other credentials. Read only the credential needed for the requested generation task.
- If the configured key or generation endpoint is unavailable, report the concrete blocker and continue with useful prompt or workflow preparation where possible.
- Follow repository-specific image-generation and asset-management rules when present. Do not overwrite existing assets unless the user explicitly requests replacement.

## 版本与上下文清理

- 重做、修订完成并验收后，只保留当前有效版本；主动删除被替代的旧成片、旧字幕、旧候选图、废弃稿和无用中间文件，并同步移除当前入口中的旧版引用。
- 不自动保留备份、归档或为旧生成物创建 Git 快照；仅保留当前生产依赖、有效角色参考和简明 QA。用户明确要求保留时例外。
- 当前状态文档直接更新到最新结果，不叠加过时状态、失败尝试和版本演进记录，避免污染上下文。

## 视频制作

- 按 `rules/shared/video-workflow.md` 和对应线路的现行规则执行，不在本文件另设配音音色或音线确认门禁。
- 旁白交接时提供干净的剪映输入稿，并依据叙述主角性别建议男声或女声；用户负责在剪映生成旁白分段，助手负责独立 SRT、正文画面与视频。
- 用户已生成旁白时，先读取草稿中的实际分段和时间信息，再确定最终字幕与画面时间线；不要求用户手工制作字幕或视频。

## 剪映草稿调整

- 剪映草稿创建、修改和检查优先使用已配置的 Jianying AutoEdit MCP，不操作前台剪映界面。悬疑片头预设整合的唯一流程和验收要求见 `rules/shared/video-workflow.md` §J。
