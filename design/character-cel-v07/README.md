# 角色线稿赛璐璐方案 V07

状态：双人概念板与ZERO、ORACLE两张正交Apose三视图均已生成并检查，可用于低模建模参考。当前概念板是平面角色设计参考，最终真3D模型应由用户工具生成，并采用toon渲染；本图不是模型文件。

## 文件与来源

- duo-concept-v07.png（1536×1024）：ZERO与ORACLE战斗姿态双人概念。
- style-reference-user.png：用户提供的画风参考，原样保存在本目录。
- 生成工具：Codex内置 image_gen。
- 输入参考图一：character-3d-combat-v06/duo-combat-v06.png，仅锁定ZERO/ORACLE身份、脸、发色、简单战斗服、动作与小道具。
- 输入参考图二：本目录style-reference-user.png，仅用于清爽线稿、平涂色块、少量硬边阴影和设计板留白。未沿用其中人物的服装、武器、发饰或装饰。
- 未复制外部角色设计；V06复杂光影三视图作为历史稿，不是V07模型参考。

## 目视检查

ZERO与ORACLE均为全身女性角色，姿态有战斗准备感，人物脚部完整。ZERO短银发、黑白短实验战斗夹克、青色标识、轻量护腕/单膝护具、小型青色工具；ORACLE黑长发红瞳、黑白简化AI战斗服、单枚小机械环、红色反馈灯。图面使用浅底清晰线稿与少量平涂阴影；未出现复杂装甲、复杂道具或高光塑料感。三视图已完成；最终模型、绑骨和动作仍待用户生成后联调。

## 成功生成的最终提示词

Create a revised two-character concept sheet using two references with clearly separated roles:
- Reference image 1 (the V06 ZERO/ORACLE combat duo) defines the identities, faces, hair colors, simple combat outfits, poses, lights and small props to preserve.
- Reference image 2 (the user style reference collage) is STYLE ONLY: use only its clean controlled anime line art, crisp cel-shaded flat color blocks, white/very light background, small number of hard-edge shadow tones, tidy character-design presentation. Do not copy any specific character, clothing, hairstyle ornament, horn, flower, weapon, pose, costume, or collage layout from reference 2.

Make one clean landscape concept presentation with exactly two complete young adult women, full body with head and shoes visible, separated left and right against plain white or very pale gray. Only text: ZERO and ORACLE. Clear simple anime model-design art, not CGI and not a plastic 3D render. Use steady dark linework, mostly flat local colors and only 2–3 controlled hard-edge cel shadow tones; no glossy highlights, no gradients, no painterly realism, no low-poly triangular shading.
Keep ordinary compact six-head proportions, fully covered outfits, and low detail count. Both characters should clearly be ready for an action game through balanced, slightly turned dynamic stances, not standing like office workers.
LEFT ZERO: young adult woman, short silver-gray hair with a few outward tips, one small cyan square hair clip, confident focused expression. Preserve the V06 simple black-and-white short experiment-combat jacket, dark shirt, fitted black pants, flat athletic shoes, small cyan chest light, one modest wrist cuff and one knee pad. Hold the same kind of small compact cyan-edged pulse tool; keep it short and unobtrusive. One knee softly bent, slight forward angle, hands and face readable.
RIGHT ORACLE: young adult woman, long straight black hair, clearly visible red eyes, simple black-and-white AI combat outfit and dark fitted legwear, simple low boots, one small thin segmented ring behind the head and a small red feedback light. Keep her composed and self-directed in a light defensive stance, one hand open with a very small red feedback glow, other hand ready; do not clasp hands.
Maintain V06 character identity and clothing. Keep both women simple and easy to model. No extra props, no extra mechanisms, no large armor, no large weapon, no backpack, no oversized ring, no revealing clothing, no scenery, no panels, no UI, no effects clutter, no shadows beyond simple cel shading and subtle ground marks.

## 最终建模参考文件

- ZERO：ZERO-three-view-v07.png（1536×1024），正交正面/侧面/背面及独立小工具正/侧视图。
- ORACLE：ORACLE-three-view-v07.png（1536×1024），正交正面/侧面/背面及独立单环正/侧视图。
- 三视图身份与服装参考：本目录duo-concept-v07.png。
- 三视图线稿/平涂风格参考：本目录style-reference-user.png（仅用风格，不复制其中人物、武器、角、花饰或服饰）。
- V01–V06均为历史方向，不作为当前用户建模依据。
- GLB尚未生成；用户将基于这些参考图自行生成模型，之后再与游戏项目联调。本次交付均为2D建模参考图，不是GLB或已完成模型。

## ZERO-three-view-v07.png 实际提示词

Create a clean character model-reference turnaround for ZERO.
Reference roles: first image is the exact ZERO identity, face, hairstyle, combat outfit, color blocks and proportions to preserve. Second image is style only: clean restrained anime linework, flat colors, simple clear character-sheet presentation and limited hard-edge cel shadows. Do not copy its characters, clothing, horns, flowers, weapons, ornaments or poses.
Wide landscape sheet with three equally sized columns labeled FRONT, SIDE, BACK, plus ZERO. Plain pale-gray background. Clean 2D anime setting-sheet presentation: confident tidy black line art, broad flat local colors, only two simple hard-edged shadow tones. No 3D render lighting, no gradients, no plastic gloss, no low-poly facets, no triangular shading, no ground contact gradients.
Show the same young adult woman ZERO three times in strict orthographic projection: front facing viewer, exact side profile facing right, and direct back view. Identical neutral A-pose in every panel, arms slightly extended diagonally down about 25 degrees from horizontal, open hands, fingers simple and readable. Legs straight, slightly apart. Same overall height, head-top level and foot baseline. Entire hair, body and shoes inside frame with clear safety margin; nothing cropped. Not the combat pose from the concept.
Preserve V07 ZERO exactly: feminine young adult face, short silver-gray bob with flipped tips, one cyan square hair clip; white short experiment-combat jacket with one broad black diagonal panel, black inner top, one small cyan chest light; fitted black long pants; flat white/gray athletic sneakers; exactly one modest wrist cuff on the character's anatomical right wrist and exactly one simple knee pad on the character's anatomical left knee. Keep asymmetry on the correct anatomical sides in all views, reversing screen placement in the back view. No extra armor, straps, pockets, pattern pieces, logos or gear.
Reserve a short clean band below the figures for the single small cyan pulse tool shown separately in simple front and side orthographic views. Do not put a tool in the character's hands. Small, simple object; no extra prop.
No shadows under characters, no scene, no UI, no effect marks, no additional people. Only text ZERO and FRONT/SIDE/BACK. Keep the same simple design across the three views.

## ORACLE-three-view-v07.png 实际提示词

Create a clean character model-reference turnaround for ORACLE.
Reference roles: first image strictly defines ORACLE's V07 identity, feminine face, long black hair, simplified AI combat outfit, small halo, red light and colors. Second image is style only: clean restrained anime linework, broad flat colors, simple design-sheet presentation and only a couple of hard-edge cel-shadow tones. Do not copy any characters, clothes, horns, flowers, weapons, decorations or poses from the style reference.
Wide landscape sheet with three equally sized columns FRONT, SIDE, BACK, plus ORACLE. Plain pale-gray background. Clean 2D anime setting-sheet presentation: crisp tidy line art and flat local colors, only two simple hard-edged shadow tones. No 3D render lighting, no gradients, no plastic gloss, no low-poly facets, no triangle shading, no ground-contact gradients.
Show exactly the same young adult woman in three strict orthographic views: front facing viewer, exact left-facing profile, direct back. Same neutral A-pose in every panel: arms gently extended diagonally down about 25 degrees from horizontal, hands open with simple readable fingers, legs straight and slightly apart. Keep the same character height, top-of-head level and foot baseline. Entire hair, ring, body and shoes visible with clear margin. No combat pose or hand effects.
Preserve V07 ORACLE exactly: young adult feminine face and visible red eyes in front/profile; long straight black hair with only a few large simple geometric sections; simple white high-collar AI lab/combat tunic ending around upper thigh, black inner/side panel and dark fitted leggings; clean simple low boots; one tiny red chest feedback light. Keep the outfit simple with only a few broad color blocks, fully covered and easy to model. No added armor, straps, gadgets, skirt ornaments or robe tails.
There is exactly ONE small lightweight segmented mechanical ring around/just behind the top of her head, matching the V07 reference, with one red segment/node only. Treat it as the same physical thin ring in all views, in the same horizontal plane and at the same height relative to the head: front/back show the same flattened ellipse with corresponding red marker placement mirrored as viewed from opposite sides; side view shows the correct narrow edge-on ellipse and actual ring thickness. Do not add another ring. Also show this same single ring separately detached below the figures as small front and side orthographic accessory studies. No glow or effects.
Keep hair shape, face, tunic color panels, ring size/segments and red lamp consistent across all views. Full figures uncut, simple anatomy, no extra props, no other text beyond ORACLE and FRONT/SIDE/BACK. No scene, UI, shadows, or decoration.

