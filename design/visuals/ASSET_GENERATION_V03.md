# 角色PNG生成记录 V03

状态：四张角色素材候选已生成，等待项目负责人做最终视觉验收与集成；尚未接入实机场景。

## 来源与方法

- 工具：Codex 内置 image_gen，使用原生透明背景选项（transparent_background=true）；无外部图片素材。
- 原始生成文件保留在 Codex generated_images。
- ZERO待机、ORACLE待机以早期角色设定板作身份/风格参考；各自动作图以相应待机图作唯一参考，以保持角色一致。
- 透明度与尺寸使用 PNG IHDR/IDAT 数据通过 Node.js 内置 zlib 检查。四张均为 8-bit RGBA 真透明PNG，alpha最小值为0，未使用棋盘格伪透明。
- 生成图仍需在Three.js场景中核对缩放、脚底锚点、透明晕边与镜像方向。

## 资产检查

| 文件 | 尺寸 | alpha>170轮廓边界 | 检查结论 |
|---|---:|---|---|
| zero-idle.png | 1024×1536 | [172,24]–[846,1514] | 银灰短发、黑白实验服、青色胸灯和短刃；三分之四朝右；脚完整。2个低alpha像素触及画布边缘，强轮廓有充足留白。 |
| zero-attack.png | 1199×1312 | [51,41]–[1160,1284] | 同角色身份，三分之四朝右；前踏挥刃，脚与剑完整。8个低alpha边缘像素，可能来自青色光效/边缘晕染。 |
| oracle-idle.png | 1024×1536 | [87,16]–[934,1506] | 黑长发、红瞳、简化黑白实验长衣、红色识别灯和机械环；三分之四朝左；光环与双脚完整，无可见像素触边。 |
| oracle-cast.png | 1024×1536 | [25,14]–[996,1505] | 与待机图同向同造型，一手抬起施法，红色符号在手边；光环与双脚完整，无可见像素触边。 |

上表轮廓边界以alpha>170计算；低alpha柔边不会计入强轮廓边界。脚部检查显示每张均留在画布内。零角色攻击图略宽于其他姿势，运行时应使用alpha裁切与脚底重心锚定。

## 最终提示词

### zero-idle.png

参考：outputs/betray-the-algorithm/design/visuals/character-board-v01.png

Create one standalone production character sprite illustration PNG for ZERO, matching the silver-haired ZERO identity and clean high-quality anime rendering from the provided character-board reference. Transparent background. Full-body entire head, hair, coat hem, both feet, and held short energy blade fully inside frame with generous transparent margin; character centered horizontally and vertically, foot midpoint on canvas centerline.
A youthful adult anime fighter, approximately six heads tall, not chibi. Three-quarter front view facing to the RIGHT, both eyes and enough of the face visible, compact readable combat stance. Short silver-gray layered hair, calm focused blue-gray eyes, black inner combat suit, a simplified knee-length white-and-charcoal experimental lab coat with a few bold clean panels and restrained folds, black gloves and boots, one bright cyan identification lamp on the upper chest, short slim cyan energy blade held low in the right hand. Clothing simplified for animation and readable silhouette, crisp edges, tasteful 2-3-tone cel shading, refined face and clothing details, high-quality polished anime game character art. Consistent cool palette: paper white, graphite, silver-gray, cyan accents.
No environment, no floor, no cast shadow, no frame, no logo, no text, no props beyond the short blade, no halo, no duplicate character, no cut-off silhouette. Actual transparent alpha background, not a checkerboard or white fill.

### zero-attack.png

参考：outputs/betray-the-algorithm/src/assets/zero-idle.png

Create a single transparent-background full-body action sprite of the EXACT same ZERO from the reference image. Preserve her silver-gray bob haircut, face, age, black inner suit, simplified white-and-charcoal lab coat, chest cyan ID lamp, gloves, boots, body proportions, and polished anime cel-rendering style. Keep the design animation-friendly and crisp; no redesign. Six-head-tall adult anime proportions, not chibi.
Three-quarter front view, clearly facing RIGHT, both eyes and face visible. Dynamic readable sword attack: planted forward step, torso twist, one arm extending the same short cyan energy blade forward in a clean slash, coat panels and hair lifted slightly by motion. Both legs and both boots entirely visible; no motion blur that obscures the body. Center the body and feet midpoint on the canvas vertical centerline; leave generous transparent margin on every side including above hair and below boots.
True transparent alpha background, clean cutout silhouette with no halo, no glow cloud outside the blade, no background, no floor, no cast shadow, no duplicate, no frame, no text, no extra people, no cropped body parts.

### oracle-idle.png

参考：outputs/betray-the-algorithm/design/visuals/character-board-v01.png

Create one standalone full-body transparent PNG character sprite of ORACLE, matching the black-haired, red-eyed ORACLE identity and clean polished anime rendering in the provided two-character reference board. Only one character, no board layout.
A young adult anime female boss, approximately six heads tall, not chibi. Three-quarter front view clearly facing LEFT, both eyes and face visible. Full body from very top of hair and complete mechanical halo to both boots; leave visible transparent padding above halo, below feet, and on both sides. Center the feet midpoint along the canvas vertical axis for easy ground anchoring.
Long flowing black hair with a few clear separated locks, vivid red eyes, poised calm expression. A simplified animation-friendly black-and-white experimental long coat over a fitted dark suit, clean angular coat panels ending around calf level, restrained red lining and small red identification light on upper chest. Compact floating mechanical halo above head: one clean metal ring with only a few simple red marker tabs. Slim black boots. Elegant but practical readable boss silhouette, refined face, crisp anime line art, clean cel shading with two or three shadow tones, controlled contrast, limited palette of charcoal, paper white, steel and coral red. Keep costume modest, simple and distinct from a flowing bridal gown.
True transparent alpha cutout background. No floor, cast shadow, glow cloud, environment, text, UI, frame, logos, extra people, props, cropped hair/halo/coat/feet, or checkerboard.

### oracle-cast.png

参考：outputs/betray-the-algorithm/src/assets/oracle-idle.png

Create one full-body transparent-background casting pose sprite of the EXACT same ORACLE from the reference image. Preserve her identity, face, long black hair, red eyes, mechanical halo, simplified black-and-white experimental long coat, fitted dark suit, restrained red lining and red chest marker, boots, proportions, and polished anime cel-render style. Six-head-tall adult anime proportions, not chibi. No redesign.
Three-quarter front view clearly facing LEFT, both eyes and face visible. Dynamic boss spell-casting pose: feet planted, torso upright and stable, one arm raised with open gloved hand at shoulder-to-head height, palm angled outward as if projecting a precise attack; other hand lowered near torso. Hair and coat panels lift slightly from the motion, but do not hide legs or feet. Preserve the same clean mechanical halo, with a few red marker tabs. Add at most a small restrained red energy glyph close to the raised hand only; it must not obscure the body or create a background aura.
Show complete halo, hair, coat hem, both legs and both boots within frame. Center feet midpoint on the canvas centerline; leave generous transparent padding on every edge. Crisp silhouette, clean outfit panel details, restrained two-to-three-tone cel shading.
True transparent alpha background. No environment, floor, cast shadow, glow cloud, text, UI, border, duplicate character, extra props, cropped silhouette or checkerboard.
