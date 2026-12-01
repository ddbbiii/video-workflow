# 你擦屁股，是真的擦干净了吗？

30 秒竖屏纯画面样片，1080 × 1920，30 帧/秒，无音轨和字幕，供后期添加文字与叹气声。画面由 React 和 SVG 绘制，渲染无需原始参考视频或外部图片。

## 预览和导出

在本目录用 Node.js 24 和 pnpm 11 运行。

```sh
pnpm install --frozen-lockfile
pnpm preview
pnpm check
pnpm render
```

`pnpm preview` 会在终端显示 Remotion Studio 地址。选择 **TissueZoom** 即可拖动时间线。导出会在本目录生成 `tissue-zoom.mp4`。Remotion 默认管理渲染用浏览器。macOS 上也可以指定已安装的 Chrome。

```sh
pnpm render --chrome-mode=chrome-for-testing --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```

## 画面节拍

- 0–3 秒：火柴人从马桶上起身。
- 3–8 秒：第一次擦拭，纸上出现深褐色印迹，镜头推进到纤维。
- 8–12 秒：第二次擦拭，纸边继续横过接触面，印迹变浅，镜头沿臀沟推进。
- 13–18 秒：第三次擦拭，镜头保持微距跟随纸边擦过，纸上只剩淡黄色印迹，再推进到残留颗粒。
- 18–22 秒：镜头拉回火柴人，供后期加入叹气声和感悟文字。
- 22–30 秒：火柴人穿上内裤，镜头推进到布纤维触及残留小球。

## 修改画面

- [timeline.ts](src/timeline.ts) 管理三次擦拭、镜头和视角变化。前三轮之间保持近景、逐步放大到纸纤维、褶皱和残留小球。18 秒后保留既定拉回火柴人与穿内裤微距镜头。
- [StickFigure.tsx](src/StickFigure.tsx) 负责马桶开场、火柴人、叹气动作和提内裤。[Paper.tsx](src/Paper.tsx) 负责近景纸巾、压花、纤维和由深褐到淡黄的擦拭痕迹。
- [Residue.tsx](src/Residue.tsx) 负责逐轮减少的残留薄膜和提纸时牵出的细丝。[MicroscopicSection.tsx](src/MicroscopicSection.tsx) 负责薄膜颗粒和皮肤细纹。[MolecularContact.tsx](src/MolecularContact.tsx) 用小球和布料纤维表现微观接触。

微观接触和组织纹理为二维视觉示意。
