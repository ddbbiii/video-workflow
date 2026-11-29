# 悬疑视觉规则

> 2026-11-12 重整 v2。本次只做三件事：把风格做成**可直接复制、不可改写**的提示词块；把"破败"与"构图"写成可执行的词表和硬要求；明确**本地文生图废弃**。
> 技术约定（三镜法、运镜白名单、2×2 裁格、manifest）复用历史共享真源 `../shared/visual-production-tech-legacy.md`，本文件不复制。
> 历史版本已不作为执行依据；当前规则以本文件和共享规则链接为准。

## 一、口径（一页判据）

**低饱和破败调查漫画空间 + 成熟简化的哑光二维人物。**

- 调查漫画：画面是"证据—空间—人"的关系图，不是电影剧照。观众看的是"哪儿不对劲"，不是"拍得多好看"。
- 破败：旧、用旧、有损耗；**不做废墟化**。
- 人物：低复杂度的大形体、清晰深色轮廓、哑光平面和少量硬边明暗；保留成人比例与可读表演，不做写实皮肤、厚涂或 3D。

三个不许：

1. 不许照片感、写实渲染、3D/CG 质感；
2. 不许新装修、样板间、无使用痕迹；
3. 不许废墟化（塌墙、瓦砾、破洞、植物入侵、烧焦）。

判据：

- 抽一帧给没看过剧情的人，能否说出"这是哪儿、有什么物件、谁来过"；说不出即构图失败。
- 人物帧：像照片、像厚涂、像 3D，都算偏离。

## 二、风格块（唯一真源）

**规则**：每镜提示词 = `STYLE_POS` + 本镜内容；`STYLE_NEG` 原样带入负向。两块**只能整段复制**，不得改写、翻译、缩写、增删形容词。单集不得自写风格串；需要偏离必须先经用户批准，并在该集 `PROJECT_STATE` 登记为局部覆盖。

`STYLE_POS`：

```text
desaturated graphic-suspense illustration, mature adult 2D characters with simplified
low-complexity forms, clean dark contours with restrained line-weight variation, matte
flat color planes with only one or two broad hard-edged shadow values, minimal facial
marking and generous uninterrupted negative space, cool pale-grey and charcoal palette
with dirty ivory surfaces and one restrained muted accent color, quiet psychological
horror mood, ordinary Chinese urban interior or street, worn and lived-in surfaces,
legible horror staging, clear foreground subject and evidence prop, slightly off-center
composition, deep focus, layered foreground occlusion in wide shots, 16:9
```

`STYLE_NEG`：

```text
photograph, photorealistic, 3d render, cgi, live action, film still, cinematic still,
35mm, shallow depth of field, bokeh, motion blur, glossy skin, realistic skin texture,
painted gradients, painterly brushwork, dense micro-detail, fine tessellation, individual
hair strands, cosmetic glamour, fancy eyelashes, anime glamour, chibi, big eyes, cute,
robot hardware, physical mask rim, mask straps, mask fasteners, empty black face holes, clean new building,
spotless, pristine, showroom, symmetrical centered hero shot, text, letters, numbers,
labels, watermark, UI, logo, gore, monster, jump-scare face
```

**正向提示词禁词**（出现即改写）：`photoreal`、`photographic`、`cinematic`、`film still`、`movie still`、`35mm`、`bokeh`、`shallow depth of field`、`hyperreal`、`3d render`、`CG`、`semi-realistic`、`painterly`、`matte painting`、`concept art`、`glossy`。

这些词会把画面拉回摄影或厚涂；2026-11-12 两集即由此漂移（见文末事故记录）。

`CEL_BOOST`（含人物、手部或近景时，追加在 `STYLE_POS` 之后）：

```text
matte 2D graphic illustration, simplified adult facial construction, broad uninterrupted
planes, crisp dark contour marks, one or two quiet hard-edged shadow shapes, sparse
readable facial details, no glossy rendering
```

组合规则：

- 环境/空镜：`STYLE_POS` + 本镜内容；
- 含人物、手部、证据特写：`STYLE_POS` + `CEL_BOOST` + 本镜内容；
- GPT 图片 API **没有独立负向参数**：`STYLE_NEG` 以 `Avoid: ...` 追加在整条正向末尾，一次生成一条 prompt。

2026-11-29 更新：人物画法以 `assets/悬疑/styles/character-style-04-mask.png` 为视觉锚点，使用低复杂度哑光平面、宽阔留白、简化面部和少量大明暗。图中具体眼部与表情不作为所有角色的共同造型。该图仅用于二维静帧画风参考，不引入 3D 建模或动画流程。

面具女补充参考：[模型外观预览](../../assets/悬疑/styles/character-mask-woman-model-reference.webp)与[原型正面定妆图](../../assets/悬疑/styles/character-mask-woman-prototype.png)。模型图用于观察角色轮廓和配色，画面表现仍以二维锚点为准。

## 三、破败（每镜都要写）

| 级别 | 定义 | 词表 |
|---|---|---|
| 旧（必须） | 用旧、有生活痕迹 | 掉漆、水渍、灯罩发黄、划痕、贴补、锈、积灰、杂物、晾衣、塑料凳、旧日历 |
| 破败（上限） | 局部损耗 | 墙皮起翘/剥落、瓷砖缺角、门框变形、电线外露、地砖污渍、胶带补丁 |
| 废墟（禁止） | 结构性崩坏 | 塌墙、瓦砾、破洞、植物入侵、烧焦、荒废多年 |

每镜写提示词时必须包含：

- **≥2 处损耗证据**：`peeling paint` / `water stain` / `rust` / `cracked tile` / `scuffed skirting` / `yellowed plastic` / `taped repair` / `chipped enamel`；
- **≥1 处生活痕迹**：`drying laundry` / `stacked bowls` / `slippers` / `wall calendar` / `plastic stool` / `thermos` / `mended tape` / `worn cushion`；
- 两者都写在**前景或焦平面**，不能交给背景虚化（STYLE 已禁浅景深）；
- 不写 `clean / new / pristine / tidy / minimal / spotless / fresh paint`。

## 四、构图与逐镜提示词

### 4.1 构图（调查漫画，不是电影剧照）

- 平视或轻微俯仰，单点透视，深焦；前后景都可读；
- 主体偏置：主体中心落在 1/3 线附近，不居中、不对称；
- 前景遮挡至少一层（门框、椅背、晾衣杆、帘子、货架），形成"在门外看"的调查视角；
- 证据占画面高或宽 ≥1/6，在焦平面，不被人物完全挡住；
- 空间类异常用固定机位长镜；
- 一镜只承担一次信息增量，同一镜不反复推拉；
- 禁：35mm、浅景深、bokeh、对称居中、英雄机位、浓雾糊主体。

### 4.1.1 构图语法（2026-11-14 起，与人生体验线共用）

真源：`../shared/shot-composition.md` §五。本线沿用它的四参数（机位/焦段/站位/前景）与三层信息，只调默认档位：

| 参数 | 本线默认 |
|---|---|
| 机位 | **中/远**：门外、走廊尽端、楼梯下、隔窗、隔帘 |
| 焦段 | **24–28mm 广角深焦**（§4.1 已禁 35mm 与浅景深） |
| 站位 | 左/右三分之一线，不居中；调查者可背对或侧对镜头 |
| 前景 | 至少一层遮挡（门框/帘子/晾衣杆/货架/栏杆），压住画面边角 |

- **人物尺度**：以同画面的门为参照，人物高 ≈ 门高的 0.55–0.65；**不得为压占比把人画小**。
- **占比**：E ≤1/5、M 约 1/3、C ≥1/2，靠机位与前景实现，不写百分比指令。
- **三层信息**：前景遮挡物、中景人物与在用家具、远景走廊/窗/门洞，三层各写**具体物件**（本线的前景常常同时是"损耗痕迹"的落点，按 §三 写）。
- **验收**：联系表人工过；像素占比类自动指标只作参考。

### 4.2 逐镜提示词顺序

1. `STYLE_POS`（原文）
2. 主体与数量、姿态
3. **构图语法**：机位（近/中/远）+ 焦段（24–28mm 深焦）+ 站位（三分线）+ 前景遮挡物（见 §4.1.1）
4. 前中后景与遮挡关系（三层各写具体物件）
5. 光线来源与方向（全画面只留一处暖光落点）
6. 证据、位置与占比
7. `fact`：这一镜观众必须看懂的一件事（与分镜表同字段；空则删/并，不硬拍）
8. 本镜禁止项（含文书类"无可辨字形"）

### 4.3 写完自检（人工过一遍，不设风格门禁）

- [ ] `STYLE_POS` 原文照抄，`STYLE_NEG` 已带
- [ ] 无禁词
- [ ] ≥2 损耗 + ≥1 生活痕迹，且在前景/焦平面
- [ ] 主体偏置 + 一层前景遮挡
- [ ] **构图四件套齐**（机位/焦段/站位/前景），**人物高 ≈ 门高 0.55–0.65**，没有被压小
- [ ] 三层信息各写具体物件，不只写"背景是一条走廊"
- [ ] 证据 ≥1/6、不被挡
- [ ] 人物镜有 `character_id` 与锚点
- [ ] 画面内无可读文字
- [ ] `fact` 一句话写得具体，且不与同场其他镜重复

**`fact` 与呼吸镜（2026-11-15）**：

- 空 `fact` 先删镜或并镜，不靠"手要扶门框"这类单镜修辞补；门禁见 `../shared/shot-composition.md` §六。
- 构图按 3–4 镜一组验收（全景 → 人在界线上 → 他看到的东西），不按单帧判"讲不讲得清"；单帧只判风格与破败。
- 呼吸镜（不承担信息的人物镜）**暂不设配额**：目前只有 2026-11-14 小批的 2 个样本，等有 2–3 个正式集的样本再定，不从单张图反推规则。

### 4.4 示例（照这个密度写，不要只写名词）

环境镜：

```text
dim fourth-floor corridor of an old Chinese apartment building, peeling green paint along
the skirting, a dark water stain spreading down from the window frame, one dead sensor lamp,
a plastic stool and a stack of old newspapers beside the door, cold grey window light from
the far end, no people, no readable text
```

人物镜（背影）：

```text
medium shot from behind: a lean Chinese man in his late thirties, short black buzz cut,
dark navy work jacket with a blank rectangular badge patch, dark grey trousers, black
gloves, standing before an open metal junction box, his shadow thrown long across the
scuffed wall, rust bleeding from the box hinge, a coiled extension cord on the floor, cold
corridor light from behind, face not visible
```

## 五、恐怖度与证据

（原 §二 与原 §五 加工项；编号沿用，便于旧文档引用。）

- 恐怖来源排序：**空间不合理 > 生活痕迹 > 人物缺失 > 动作领先 > 怪物现身**；怪物最后出现，甚至不出现。
- 恐怖感来自构图、空旷、冷色、异常物件、生活痕迹与空间不合理，**不来自压黑**；暗部保留细节，关键物件一眼看清。
- 后期只允许轻微压抑：冷灰蓝、低饱和、适度对比与锐化；不得重暗角、重颗粒、糊化、全局低亮度。
- 人物风格保持成熟简化动漫方向；偏离需先经用户批准并记为单集局部覆盖。

本线加工项：

1. 证据特写独立生图，不进网格；
2. 证据最小占位：不小于画面高或宽的 1/6，且不被前景人物完全遮挡；
3. `manifest` 增 `evidence_id`，与 `narrative.md` 证据链编号绑定；
4. 反转镜备两版：同构图、揭示前后两种状态差（光线、物件位置、人物在场）；
5. 空间类异常优先固定机位长镜；
6. 禁止同一镜反复推拉充当新信息；
7. 文书类证据不硬抽：病历、告知书、预约卡、工单、门禁记录等优先后期排版道具卡；生图只负责场景、手部与纸面质感；每件最多重抽 2 次；100% 裁切下不得有可辨字形，伪文字必须糊掉或遮住。

全片禁止项：

- 怪物化（尖牙、多肢、腐肉）、像素溶解、无意义故障条、镜头噪点特效；
- 写实脸、幼态 Q 版、出戏简笔画；
- 画面内文字、水印、伪文字、UI 面板、分栏排版；
- 用黑场或纯色块代替画面；
- 同一装饰母题反复使用。

**私人日记的排版规则**

- 私人日记默认用**清松手寫體 2**（`JasonHandwriting2.ttf`），保留细而清楚的钢笔笔迹。原样字库见 [JasonHandwriting](https://github.com/jasonhandwriting/JasonHandwriting)。同一作者跨页沿用同一笔迹。多人日记可以用不同的字形、字距或落笔习惯区分，仍需在缩到手机画幅后读得清。
- 纸面正文后期排版。生图负责空白纸面、材质和背景，保留可替换的独立纸页层。私人日记只排日期与当下需要读的一两句正文。用到具体时分秒时，统一放在画面外层的时间码上。
- 该默认用于悬疑线的私人日记。值班簿、公文、物资簿及其他证据按各自的书写用途排版。

### 5.1 引入图：按故事类型建立强悬念

悬疑线引入图默认比正文更激进。恐怖类首眼应感到明确的恐怖、不安与压迫；推理类应让观众看见具体的证据矛盾、危险或信息反差，不强加恐怖元素。不能只画成普通对话或精美人物插画。此要求适用于后续新作及用户点名重做的引入图。

以下恐怖表现条款用于恐怖类；推理类复用其中的构图、可读性和剧情一致性要求，以谜题和证据是否清楚为验收依据，不要求恐惧表情或压迫体验。

- 先选择本集最有冲击的异常或威胁，并把异常证据与人物反应放在第一视觉层；不能只靠文案解释哪里恐怖。
- 允许更近的机位、逼近画框的人脸与手、挤压空间的前景遮挡、不舒服的视线与距离、大片硬边阴影和冷暖割裂，形成无处退让的压迫感。姿态和表情体现恐惧、疲惫、僵硬或失控，避免无关的微笑、摆拍和温情氛围。
- 恐怖必须由本集剧情支撑；不凭空加怪物、鬼脸、血腥或新事件，不为夸张把中年角色画成老人。保持角色身份、年龄、关键道具和画风连续。
- 激进体现在构图、异常对照和情绪强度，不用全局压黑、浓雾或重暗角掩盖画面；暗部有细节，人脸、手部和题眼证据仍清楚。沿用本文件原样风格块。
- 优先让观众进入当事人的位置：按剧情选第一视角、贴身越肩、被注视或被阻拦的机位，使危险、异常或他人的反应直接作用于观众；不把第一视角设为所有故事的固定模板。
- 用具体动作、生活痕迹与前后状态对照承载恐怖。单纯瞪眼张嘴、增加皱纹、放大食物等道具，容易只表现惊讶或抢走题眼；应让观众看清动作的动机、代价，以及异常影响了什么。
- 熟悉场地与发生变化的用途、物件或人物状态可同框对照，让环境参与叙事。所用锚点必须在本集成立，不为气氛凭空添加空间事实。
- 复核观众是否只是旁观人物吃惊，还是已经感到自己正被注视、困住、追近或面临损失；具体体验由本集剧情决定，不机械套用抓腕、鬼影或某一动作。
- 交付前按两点目检：不读文案是否已有压迫与不安；读文案后能否立即对应具体异常。若仍像普通交流或只有冷色，重做相关画面。

## 六、单集角色定妆与连续性

角色按每集剧情独立设计和生图，不维护跨集角色库，不登记复用候选，也不为节省生图次数复用其他集的角色。每集角色参考集中放在 `projects/悬疑/episodes/<episode>/image/anchors/`，由该集 `storyboard/CHARACTER_LOCK.md` 指定。

批量生图前完成本集角色锁定表，明确角色身份、年龄、体态、发型、服装、关键道具、出现镜头和对应参考图。主角及需要跨镜连续的配角按镜头需要生成足够的正面、侧面、背面或面部参考。参考图数量、格式和补图次数按实际画面要求决定，不设为省成本的硬上限。

每个含角色的正式镜头都使用本集对应角色参考，提示词与 `manifest.character_ids` 使用本集角色标识。试生确认脸型、发型、服装、体态和画风与本集设定一致后再继续批量。出现漂移时补充或重做本集参考，直到画面满足要求。

跨集边界：

- 不查找或维护共享角色池；不沿用其他集的脸、三视图、角色设定或角色提示词。
- 不创建全局 `CHARACTER_SPEC.md`、复用适配表或角色资产登记。
- 角色在同一集内需要连续时，继续使用该集已锁定的参考；续集也按当集需求重新设计、定妆。
- 单集图像和角色锁定材料归属于对应单集。完成该集交付后，按工作区清理规则处理无生产用途的中间材料。
- 不为统一感强行让不同故事共用同一张脸；其他线路资产也不自动继承为悬疑角色。

## 七、技术约定与通道

**复用项**（细节回历史共享真源 `../shared/visual-production-tech-legacy.md`，不复制）：三镜法、静帧运镜白名单、生图约定（含 2×2 裁格内缩 3–4 px）、manifest 字段。

**执行件**：推拉/平移一律走 `shared/camera-motion/camera_motion.py`（浮点亚像素、帧数精确），禁止 ffmpeg `zoompan`；motion plan 过 `shared/camera-motion/validate_plan.py`。

**生图只走 GPT 图片 API**：

- 路由唯一事实源：`shared/image-api/channel-policy.json`；当前 `v9-dklb-only`：所有生产图片和网格请求统一使用 `dkl-b`（2048×1152）；`new2`、`old` 和其他通道不自动调用。
- 角色锚点按 `channel-policy.json` 的镜头级轮询分配；关键角色先做小样验收，禁止路由到已退役通道。证据、手部、推近 >6% 用 single；环境与人物全身/中景用 2×2。
- 人物画法稳定性按 `dkl-b` 批量前 6 镜画风小样门禁验收；尺寸断言只判技术合格，不判风格。
- 记录：manifest 增 `channel`、`attempts`、`qa`、`fallback_from`、`fact`（抽检可读性用）；交付报告出通道构成。

**本地文生图禁用（2026-11-12 用户指令）**：ComfyUI / Qwen-Image / Z-Image / 内置 Codex 出图一律不得用于分镜、试生、风格测试或兜底。原因：本地模型没有赛璐璐锚点约束，2026-11-12 两集用 Qwen-Image 2512 全量出图，风格直接漂成照片/半写实。

## 八、风格资产

- 旧 SDXL LoRA 已归档到 `../video-archive/20261117-retired-assets/assets/悬疑/styles/rainnight/`；与现用图片 API 不兼容，**不再用于生产**。
- 风格锚点：以 `assets/悬疑/styles/character-style-04-mask.png` 为准；它对应 `04-mask` 原始提示词提炼出的低复杂度哑光二维人物画法。
- 各集角色按本集剧情独立设计与定妆，不建立跨集角色规范或角色库。

## 九、验收（人工）

- **风格**：抽 3 帧盲测，并与 `assets/悬疑/styles/character-style-04-mask.png` 并排看；人物若出现照片皮肤、厚涂纹理、过度细节或 3D 光泽，整集重抽，不逐镜打补丁。
- **人物**：同一角色跨镜抽 5 帧，按本集 `CHARACTER_LOCK.md` 与参考图核对；锁定信息或参考图未完成的镜头不得进入批量验收。
- **画面**：闪烁、跳变、漂移、变形、穿帮按助眠线标准检查。
- **可读性**：抽 3 帧给不了解剧情的人看，能否说出画面里有什么物件、在哪里、和谁有关。
- **序列可读性**（2026-11-15）：按 3–4 镜一组抽看，能否读出"这是哪 → 人在干什么 → 他看到了什么"；单帧不问"他在干什么"（会让铺垫镜背锅）。

## 附：2026-11-12 风格漂移事故

- 《脱水超重》：`STYLE` 写成 `photoreal cinematic film still ... 35mm, shallow depth of field`，负向词含 `cartoon, anime`；`PROJECT_STATE` 自记“局部覆盖 visual.md 赛璐璐默认，待用户确认”，但未获批即全量出 46 镜；本地 Qwen-Image 2512（cfg 1.0 / 4-step）。
- 《废弃工单》：`STYLE` 写成 `mature semi-realistic illustration`（`cel` 只用于 lighting）；未建三视图（`PROJECT_STATE` 偏离 2）；同样走本地 Qwen-Image 2512。
- 共同点：没用本文件 §二 风格块、没建角色锚点、绕开 GPT 通道；事后只查尺寸与锐度，风格无人核对。
- 结论：风格只能靠“整段复制的风格块 + 破败词表 + 构图约束”保证，不靠模型自觉，也不靠事后门禁。
