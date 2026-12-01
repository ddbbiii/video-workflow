# 擦拭镜头的 SVG 与 Three.js 材质对照

两版共用 10 秒动作时间轴，均为 1080×1920、30 帧/秒的无声样片。并排对照左为 Remotion + SVG，右为 Three.js，两版都由 Remotion 导出。

[并排视频](comparison.mp4) · [SVG 竖版](svg.mp4) · [Three.js 竖版](three.mp4) · [同帧对照图](keyframes.jpg) · [视频检查](qa.json)

同帧图从上到下是推进中段（第 53 帧，1.77 秒）、接触前（第 105 帧，3.50 秒）和抬纸后（第 246 帧，8.20 秒）。两版的镜头动线和材质构图各自实现。接触、两趟擦拭、颗粒转移和黏丝断开的时点来自[共享动作数据](src/motion.ts)。

- SVG 保持同一个剖面连续缩放。交错纤维、褶皱和毛孔跟着各自的部位移动。
- Three.js 使用连续透视推拉。纸边采用交错的三维扁纤维，皮肤褶沟使用曲面，细纹与粗糙度由材质生成。

安装依赖后运行 `pnpm run preview` 即可在 Remotion Studio 里对照两个镜头。运行 `pnpm run render:svg` 或 `pnpm run render:three` 可重新导出对应的竖版。
