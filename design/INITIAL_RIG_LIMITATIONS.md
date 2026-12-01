# ZERO 自动初绑验收记录

状态：初步检查通过，可继续接入与迭代；不是生产级绑定、动作或角色验收结论。

## 产物与方法

- 输入：`work/zero-seam-preserved.glb`；原始静态网格保留为独立文件。
- 输出：`work/zero-rigged.glb`，约 11.88 MB，65,039 个顶点、53,446 个三角面、18 根骨骼（Root 不承载顶点权重）、21 个动作 clip。
- 骨架：Root、Hips、Spine、Chest、Neck、Head，左右 UpperArm、Forearm、Hand、Thigh、Shin、Foot。
- 权重来自 ZERO 专用空间规则：按角色高度归一化，以身体纵向区间、左右侧、手臂走廊和后摆区域分配权重；手臂使用 UpperArm/Forearm/Hand 分区与肩胸过渡，后摆归 Hips。
- 21 个 clip 是脚本生成的程序化骨骼曲线。名称覆盖 Idle、Run、普攻/派生、Dodge、Guard、Parry、Skill、Ultimate、Feint、Hit、Victory、Defeat；不代表这些是动作捕捉或艺术家制作的成品动作。

## 本轮可见检查

使用 GLTFLoader 对实际 GLB 取样并渲染了 Idle、Run 两个时刻、Attack1、Guard、Ultimate，以及 Run 后视和 Attack1 三分之四视角。样帧中头部与短发稳定；外套后摆仍随髋部；肩袖、前臂与手腕轮廓没有明显断裂或爆点。该结果只说明这些姿态的截图未发现明显错误，不等于完整循环、全部视角或每个网格区域均通过。

需继续人工处理或验收：

- Attack1 视觉上像空手伸手/点指；源模型没有武器，不能把该 clip 当成已完成的持刃攻击。
- Guard 采样姿态以单侧伸臂为主，格挡意图不够清楚；Ultimate 接近双臂水平展开。需确认动作语义和实际战斗节奏，必要时替换或重做 clip。
- Run 的腿部步幅可见但偏小，手臂摆动较弱。须查看完整循环、脚底滑动和与游戏移动速度的同步。
- 肩、肘、髋、膝在更大角度弯曲时仍需检查蒙皮；当前截图不能证明接缝、交叉穿插、背面或近景都正确。

## 自动初绑的边界

- 这是按空间位置推断的初始权重，不读取角色拓扑语义，也不等于人工逐顶点权重绘制。宽袖、装备、交叠衣摆、左右贴近的表面和身体表面相邻区域可能被分错。
- 骨架没有手指、脸部、眼睛或表情控制；没有衣物布料、头发动力学、扭转骨或专用武器挂点。头颈区域按空间区间分配权重，截图没有通过头部单独转动来验证外侧发束是否都跟随 Head。
- 肩胸和身体分界依赖高度区间与空间阈值。换模型、改尺度、姿势或衣服后必须重新定标并检查，不能把 ZERO 规则直接用于 ORACLE 或其他角色。
- 动作仅驱动这套简化骨架的少数旋转曲线；clip 名称与存在本身不保证动作表达正确、命中帧正确或可投入战斗。
- 仍需检查所有 clip 的完整播放、骨架层级/变换、步态与地面接触、肩肘膝关节变形、网格与材质分区、实际运行性能和用户视觉验收。通过结构加载或若干截图不能宣称正式绑定完成。

## 复核文件

- `scripts/rig-zero.mjs`：ZERO 专用权重空间规则。
- `scripts/rig-character.mjs`：写入骨架、蒙皮数据与程序化 clip 的通用逻辑。
- `work/zero-rigged.glb.report.json`：顶点、骨骼使用数、clip 名称与文件大小。
- `work/zero-rig-idle-0_5-front.png`、`work/zero-rig-run-0_16-front.png`、`work/zero-rig-run-0_49-front.png`、`work/zero-rig-attack1-0_23-front.png`、`work/zero-rig-guard-0_5-front.png`、`work/zero-rig-ultimate-0_74-front.png`：本轮采样帧；相关后视和三分之四截图也在 `work/`。
