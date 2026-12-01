# 《背叛算法》视觉候选记录

状态：视觉候选，尚未用户批准；不是实机画面，也不是可直接切片/投产的最终资产。

## 生成方式与出处

- 工具：Codex 内置 image_gen，两次独立生成；第二张使用第一张作为唯一视觉参考。
- 来源：AI 生成，无外部素材；Codex generated_images 原始文件保留。
- 战斗目标图：battle-target-v01.png
- 角色设定板：character-board-v01.png
- 角色造型板是方向参考稿；不代表尺寸、动画或透明背景已验证。

## 战斗目标图最终提示词

stylized-concept. Create a high-quality 2D anime side-scrolling action game battle screenshot concept for the HTML game BETRAY THE ALGORITHM, explicitly a visual candidate, not approved and not actual gameplay.
16:9 landscape, true side-view gameplay camera at eye level, clear flat ground plane across lower quarter, entire bodies visible with room around silhouettes. Exactly two characters only: ZERO on the left, short silver-gray hair, black-and-white experimental lab coat, small cyan identification light; ORACLE on the right, long black hair, red eyes, a mechanical halo. They face each other in a cold blue-gray experimental observation station, readable architectural background and restrained lighting.
Gameplay state is an active boss encounter: compact clean game HUD at top with player health and stamina bars on upper left, boss health bar upper right, and a clear 3:00 countdown centered. At floor level, show a translucent frozen red warning attack zone telegraph and one small cyan vulnerability cue near ORACLE. Keep the UI sparse and legible, not dominating the scene. Sharp distinct silhouettes, anime game illustration, polished 2D painted sprites and environment, coherent scale and lighting. Horizon/ground line easy to read; no dramatic perspective, no promotional poster composition, no extra people, no additional UI panels or text clutter.

## 角色设定板最终提示词

stylized-concept character design board, use the provided prior image as the strict visual reference for the same two characters and art direction. Create a clean professional 2D anime game character reference sheet, landscape 16:9, cool blue-gray and white background, restrained technical layout, no battle scene, no HUD, no extra characters.
Show exactly two character sections side by side:
ZERO: full-body front/three-quarter standing view, short silver-gray hair, black-and-white experimental lab coat over dark fitted combat clothes, cyan identification light, same compact build and face as reference; include one large face close-up.
ORACLE: full-body front/three-quarter standing view, long black hair, red eyes, elegant white and black layered gown/armor with subtle red accents and a floating mechanical halo, same face and proportions as reference; include one large face close-up.
Crisp readable silhouettes, clean anime line art, controlled shading, consistent cold blue-gray lighting and palette matching the battle reference. Make the full-body figures completely visible head to toe and large enough for later sprite slicing. Keep the two character identities, costume details, and palette faithful to the reference. Neat separation between designs, no overlapping figures, no cropped limbs, no decorative poster treatment, no extra props, no weapons not already present in reference. No readable captions or pseudo-text; use only discreet graphic dividers if needed.

## 目视检查

- 战斗图：16:9 横向；ZERO 左、ORACLE 右；两名角色全身可见，地平面清楚。上方血条/体力/3:00 倒计时可读，地面红色预警区显眼，ORACLE 身前有青色破绽提示。角色与场景轮廓清晰，没有额外人物。
- 设定板：两名角色各有全身和面部近景，配色和服装方向延续战斗图；轮廓完整、区块分隔清楚。适合作为讨论和制作参考；复杂衣摆与光环仍需按实际切片需求重绘/拆分。

## 整合评审与后续修订点

- 图中的 1200/200/48000 等数值是生成的布局占位，与 PRD 候选数值无关；实际生命、体力与伤害以最终配置为准。
- 战斗概念图为了说明视觉语言，同时展示红色预警和青色破绽。实际战斗按阶段显示，不能让玩家把预警期误认为可重击期。
- 当前战斗图未展示完整的预测类别、锁定剩余时间和操作提示；正式 HUD 稿应补齐这些核心信息，保持紧凑，不扩成遮挡场地的大面板。
- 此版把两人画成女性、增加剑与分层长裙，属于候选造型；用户原始要求未确定性别或这些细节，须在视觉评审中确认，不能当作已批准设定。
- ORACLE 的发丝与衣摆接近画幅右侧。正式素材需保留完整透明边距，光环与长发不能扩大受击盒；战斗视觉需检查角色比例、位移空间和实际像素尺度。
- 评审页已在桌面浏览器检查：两张图片成功加载、四份文档存在、无页面水平溢出、此次页面检查无控制台错误。这只验证文档评审页，不代表游戏运行通过。
