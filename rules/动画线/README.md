# 动画线技术方案

使用 claude-stickman-shorts 的 SVG 角色、姿态和手部目标做二维演出，用 Remotion 按帧渲染。每集角色配色、发型和道具在该集配置，场景通过独立组合复用。替身使用对称黑眼缝，张嘴用平上缘、弧形下缘和牙带。

工作流沿用剪映旁白、SRT 和本地画面生成。正式制作以同期输入锁定时间，按剧情安排角色、镜头、动作和道具，在交付剪映草稿时保留源旁白和字幕。通用交付见 [共享规则](../shared/video-workflow.md)。

跨机器恢复时，从 [上游仓库](https://github.com/SyedBahjat/claude-stickman-shorts) 检出 `2fb64aa`，应用 [动画线补丁](../../projects/动画线/claude-stickman-shorts.patch)，再安装锁定依赖。

在本机动画线的 claude-stickman-shorts 目录运行：

```sh
npx remotion render src/pseudohuman/RollCall.tsx RollCall out/roll-call.mp4 --muted --scale=0.5
```
