# Three.js 动画项目

采用 video-short-animation / cartoon-shorts 的二维角色、Three.js 三维场景与 Remotion。和[火柴人动画线](../动画线/README.md)并列进行技术验证。

- [项目状态](LINE_STATE.md)
- [源码工程](video-short-animation/cartoon-shorts/README.md)
- [剪映工作流接入试验](video-short-animation-workflow-copy/testing/video-short-animation-adapter/README.md)
- [《最后一节车厢》带字幕试片](previews/last-car-subtitled.mp4) · [SRT](previews/last-car.srt) · [六场画面对照](previews/last-car-contact.jpg)
- [旧楼双人动作基线](previews/door-dialogue.mp4)

`video-short-animation/` 源码已并入本项目，直接随工作区版本管理。剪映接入试验保留在独立的 `video-short-animation-workflow-copy/` 目录。

从 `video-short-animation/cartoon-shorts/` 复跑六场列车预演：

```sh
npx remotion render src/videos/pseudohuman/LastCar.tsx LastCar out/last-car.mp4 --muted --scale=0.5 --gl=angle
```
