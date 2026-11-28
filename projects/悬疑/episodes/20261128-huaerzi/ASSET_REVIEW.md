# 《他停下了华尔兹》测试素材整理清单

盘点范围为本集 D07 表情试验、人物动画工程中与本集直接相关的素材，以及临时 Moho/Live2D 验证目录。此清单用于用户审阅，当前未移动或删除文件。

## 当前生产依赖

| 内容 | 位置 | 体量 | 建议 | 用途 |
|---|---|---:|---|---|
| D07 嘴部绑定工程及纹理 | `characters/face-asset-pilot/d07-mouth-rig-pilot/` | 756 KB | 保留 | Moho Smile 网格与嘴部/皮肤纹理，当前图集生成脚本读取它 |
| 表情图集生成脚本 | `projects/悬疑/animation-workflow/scripts/build-d07-smile-atlas.py` | 约 8 KB | 保留 | 从 Moho 工程网格烘焙 25 个表情姿态 |
| Motion Canvas 场景和依赖素材 | `projects/悬疑/animation-workflow/src/scenes/huaerzi-approach.js`、`assets/huaerzi-approach/` | 约 1.1 MB | 保留 | 当前用户认可的身体动作、夜巷构图与嘴部表情合成镜头 |
| 原角色参考与定妆资料 | `characters/face-candidates/raw/`、`characters/night-walker/`、`characters/waltz-dancer/` 及同级参考图 | 约 2.4 MB 起 | 保留 | 后续定妆、身份一致性和剧本分镜的来源 |
| 当前短镜头 | `/Users/mac/Documents/Codex/2026-11-28/face-asset-options-summary/outputs/D07-Alley-Approach.mp4` | 446 KB | 保留 | 用户已认可的动画效果样片 |

当前样片未接入整集时间线。完整动画工作流入口见 `rules/悬疑/animation-workflow.md`，当前状态见 `PROJECT_STATE.md`。

## 建议归档

这些材料不再作为本集生产输入，但保留可帮助追溯评估结果、恢复备选方案或检查素材来源。

| 内容 | 位置 | 体量 | 归档理由 |
|---|---|---:|---|
| Rive 参数模型与评估记录 | `characters/face-asset-pilot/d07-rive-model/` | 38 MB | 评估已完成；CLI 试验有效，但不是当前 Moho 图集链路。构建截图多为同一模型的重复诊断输出 |
| D07 分层 ORA 与修复素材 | `characters/face-asset-pilot/d07-layered-master/` | 17 MB | 有分层源文件和修复过程参考，但边缘质量未作为正式脸部资产验收 |
| 早期嘴部编辑试验 | `characters/face-asset-pilot/d07-mouth-edit-pilot*` | 约 1.8 MB | 结果出现比例漂移，保留一份对比与参数可解释当前为何弃用 |
| 脸部候选 QA 图 | `characters/face-candidates/qa/` | 15 MB，24 张图 | 候选未入选，原始 D07/P04 参考图仍保留在 `raw/` |
| 旧脸部参考片与早期剧情镜头 | `video/dynamic/face-reference-pilot/`、`video/dynamic/character-animation/` | 约 1.7 MB | 对比用旧样片，当前用户认可版本是 D07 夜巷接近镜头 |
| 单独嘴部预览及可移交 Moho 副本 | `/Users/mac/Documents/Codex/2026-11-28/face-asset-options-summary/outputs/D07-Smile-Preview.mp4`、`D07-Moho/`、`D07-Moho-Project.zip` | 约 4.4 MB | 早期预览和工程副本与仓库中的当前工程存在重复；如需用户留存或外部移交，可保留 ZIP |

## 建议清理

以下项目属于可重建缓存、安装材料或临时诊断输出。建议等用户确认后再清理。

| 内容 | 位置 | 目录统计 | 说明 |
|---|---|---:|---|
| Moho 安装包、分片与临时打开测试 | `work/d07-rig-scratch/moho-ranged.dmg`、`moho-official.dmg`、`moho-part-*`、`moho-open-test/` | 约 1.2 GB | 当前有效 Moho 工程已在单集目录中；安装来源与 12 个分片不属于生产输入 |
| Live2D 安装包和解压副本 | `work/d07-rig-scratch/live2d*` | 约 790 MB | 评估已完成且没有安装 Live2D；若保留评估结果，可只归档简要结论 |
| Moho 挂载卷视图 | `work/d07-rig-scratch/moho-volume/` | 约 998 MB | 这是已挂载只读卷的目录视图，统计容量与 DMG 有重叠，不代表额外同等磁盘占用；清理前需先退出 Moho 并卸载卷 |
| 临时 Motion Canvas 渲染与依赖 | `work/d07-rig-scratch/motion/`、`work/d07-rig-scratch/node_modules/` | 约 76 MB | 试验工程和依赖缓存，可从源脚本重建；其中 QA 图如需溯源可先归档代表帧 |
| 主动画工程依赖缓存 | `projects/悬疑/animation-workflow/node_modules/`、`dist/` | 约 142 MB | 依赖可从锁文件恢复，构建产物可重新生成；清理会令下次运行需要重新安装/构建 |
| Python 临时缓存及系统文件 | 单集 `scripts/__pycache__/`、输出目录 `.DS_Store` | 很小 | 不参与生产，可直接清理 |

`work/d07-rig-scratch` 目录合计约 3.0 GB，但包含挂载卷视图，不能将各项目录统计简单相加为可释放空间。其余大块主要是安装文件、安装包分片和 Live2D 解压副本。清理目标应以退出并卸载 Moho 后重新测得的实际磁盘占用为准。

## 归档位置与确认项

仓库规则指定长期归档放在仓库旁的 `../video-archive/`，该目录目前不存在。用户确认归档内容后，再按规则建立对应子目录并移动；确认清理内容后，再删除可重建缓存或重复材料。保留项继续作为唯一生产入口。

请审阅后告诉我：

- `建议归档` 是否照此执行，尤其是是否要保留可移交的 `D07-Moho-Project.zip`。
- `建议清理` 是否可执行，特别是需退出并卸载 Moho 后处理约 3 GB 临时目录。
- 是否希望旧预览只归档一份代表视频，其他重复截图与逐帧输出直接清理。
