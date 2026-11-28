# 小球音乐区域闷音实验

状态：500 环完整突破 DJ 人声混音视频与六种滤镜横向对照；独立实验，不是最终单集或 SRT，不改生产基线。

## 试听

- [完整视频：500 环全部突破，DJ 人声 D 闷音混响版](video/500环全部突破_DJ人声版.mp4)：1080×1920、60 fps，约 315.28 秒；第 500 环在 314.62 秒突破，之后保留约 0.66 秒收尾。
- [DJ 人声效果横向对照](video/DJ人声效果横向对照_500环.mp4)：48 秒，同一画面和事件声重复六次，每种 8 秒，画面内标出 A–F。
- [完整人声干声轨](audio/music-full-dry.wav)、[闷音](audio/music-full-state-muffled.wav)、[短混响](audio/music-full-state-reverb.wav)、[闷音加混响](audio/music-full-state-muffle-reverb.wav)、[短延迟回声](audio/music-full-state-echo.wav)和[无线电带通](audio/music-full-state-radio.wav)，均覆盖完整视频。
- [窄带无线电音色](audio/music-full-state-radio.wav)：环内 480–2600 Hz 带通，穿环时恢复全频。

## 区域与自动化

实验专用 [500 层轨迹](simulation/trace.json) 沿用原速度、碰撞与随机开局，不靠减速延长穿透。缺口每 50 环为一段，从 0.50 rad（28.6°）连续扩大到 2.20 rad（126.1°），随后重置为窄口进入下一段，共 10 段锥形开合。球仍按原轨迹动力学穿越实际缺口；宽口段提供更长、更连续的通过机会，窄口段保留等待与随机折返。这种开口变化延长的是“连续可通过的阶段”，单次物理边界穿越没有被减速。当前轨迹最长等待约 29.53 秒。500 个 `pass` 事件是画面、音效与区域音乐自动化的共同时间源。状态滤波用 180 ms 过渡，快速连穿会从当前混合状态重新定向。

人声素材选用 **“vocals” by Mark Lingard**（《Reflections》专辑），FMA 页面明确标注 “Instrumental: No”，长约 335.78 秒。使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；来源页：[Free Music Archive 曲目页](https://freemusicarchive.org/music/mark-lingard/reflections-1/vocals/)。根据该轨前段约 121 BPM 的节奏估计，加入 121 BPM 四拍底鼓、2/4 拍军鼓、八分踩镲和轻侧链，制成 DJ 风格人声混音；素材时长足够覆盖本次视频，不循环。每次穿环提示音电平下调约 3 dB，保留碰撞声。

处理方案：B 用 950 Hz 低通；C 加 0.42 秒短房间反射；D 叠加低通和混响；E 用 72/144/216 ms 三次短延迟；F 用 480–2600 Hz 无线电带通。完整视频采用 D（此前认可的空间闷音方向），六种横向对照共用同一 DJ 节奏和穿环自动化，整体响度按干声对齐。

人声原轨保存在 `assets/music/mark-lingard-vocals-fma.mp3`，同一原曲生成全部变体；未变速或改调。署名：Mark Lingard，《vocals》，《Reflections》，CC BY 4.0。

## QA 与复现

- [物理轨迹 QA](qa/physics.json)：500 层全部突破、完成时间、10 段缺口宽度曲线、碰撞响应、出画和残留嵌入检查。
- [状态自动化与人声处理 QA](qa/automation.json)：500 个穿环释放、下一环状态恢复、DJ 节拍、来源、音效事件数、滤波参数及六轨 LUFS 对齐。
- [完整成片与六种对照 QA](qa/effects-comparison.json)：编码、画幅、帧率、时长、响度、真峰值、重复画面相似度和完整解码结果。
- 对照视频的[首帧](qa/effects-comparison-frame.jpg)与[末段帧](qa/effects-comparison-last.jpg)用于检查 A–F 标识；[阶段抽帧](qa/gap-cycle-01-wide-end.jpg)至 `gap-cycle-04-reset.jpg` 用于检查窄到宽及重置开合。
- 完整音乐与事件音轨为 48 kHz 立体声 PCM 16-bit WAV，无浮点削波；视频为 H.264/AAC，完整解码通过。
- 自动化采样误差不超过半个样本；完整片与对照均为 H.264/AAC 并完整解码，AAC 真峰值低于 −1 dBFS。六段对照的重复画面裁去标签后，平均 PSNR 均高于 42 dB。
- 处理轨按干声响度对齐，避免响度差影响主观比较。本次未做主观耳听验收；效果选择以用户试听为准。

从工作区根目录复现：

```sh
node projects/小球/episodes/20261125-ring-state-muffle/simulation/prepare_trace.mjs
shared/runtime/librosa/bin/python projects/小球/episodes/20261125-ring-state-muffle/scripts/render_audio.py
node projects/小球/episodes/20261125-ring-state-muffle/scripts/render_complete.mjs
shared/runtime/librosa/bin/python projects/小球/episodes/20261125-ring-state-muffle/scripts/render_ab.py
```

限制：快速连穿时 180 ms 过渡会被后续事件重新定向，多个处理状态可能融合。500 环缺口开合与停顿数据基于当前固定开局，不代表其他开局。当前仍是实验片，不是正式成片或 SRT，也未改变生产规则。
