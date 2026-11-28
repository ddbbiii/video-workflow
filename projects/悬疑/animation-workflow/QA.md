# 人物动画当前验收

本轮人物基础框架已获用户认可并收尾。D07 嘴部笑容已完成 Moho 变形绑定、图集烘焙和 Motion Canvas 镜头合成，用户认可当前动画效果。唯一制作规范见 [悬疑人物动画工作流](../../../rules/悬疑/animation-workflow.md)。

| 当前样片 | 用户确认范围 | 技术规格 |
|---|---|---|
| [访客全身动作](output/visitor-review/visitor-full-body-workflow-migration-pilot.mp4) | 侧行、身体朝向、停步、回头与表情 | 5 秒、120 帧 |
| [登记员桌面接触](output/clerk-review/clerk-full-body-workflow-migration-pilot.mp4) | 人物外观、侧行停步与伸手接触 | 5 秒、120 帧 |
| [双人柜台互动](output/counter-review/counter-interaction-workflow-migration-pilot.mp4) | 同框尺度、柜台遮挡、接触、转头与露齿 | 8 秒、192 帧 |

三条视频均为 1920×1080、24 fps、H.264、无音轨，完整解码通过。双人样片已抽查接触点、转头中间帧与表情切换，未见明显断肢或接触跳位。渲染过程检查脚踝目标与手掌接触误差。

| D07 表情镜头 | 验收范围 | 状态 |
|---|---|---|
| [夜巷接近镜头](/Users/mac/Documents/Codex/2026-11-28/face-asset-options-summary/outputs/D07-Alley-Approach.mp4) | 人物靠近、停步、嘴部从冷笑逐渐拉至宽笑，Moho 网格变形烘焙后进入 Motion Canvas | 用户认可样片效果；本集整集镜头尚未接入 |

工程内的场景源码和依赖图集位于 `src/scenes/huaerzi-approach.js` 与 `assets/huaerzi-approach/`。Moho 原工程和图集构建脚本位于《他停下了华尔兹》单集目录，入口与未完成项记录在单集 `PROJECT_STATE.md`。

保留 [头部转面对照](output/body-review/访客头部转面对照.png) 与 [基础姿势板](output/body-review/基础人形姿势板.png) 作为外观和姿势参考；其 SVG 与生成脚本保留以便维护。三条当前样片共用身体与步态，不将柜台动作顺序固化为通用表演。

当前入口：pnpm render:actor island-visitor、pnpm render:actor harbor-clerk；双人复核使用 node scripts/render-motion-story.mjs。清理后工程构建、默认双人导出、三条样片规格与完整解码、本地文档链接检查均通过。

边界：新角色仍需装配原画与服装；旧 JSON 生成器不输出新版圆手身体。新故事仍需独立分镜、动作编排与逐镜头检查。本次验收不替代整集背景、字幕和剪辑交付验收。
