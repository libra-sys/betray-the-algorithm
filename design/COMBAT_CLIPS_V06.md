# V06 原创骨骼动作增量

当前状态：动作已生成，已通过实际 GLTFLoader 定格关键帧与多视角检查；未由本子任务替换 src 正式模型。只参考操作与触发逻辑，以下动作姿态与曲线为本项目本地原创，没有复制外部动画资产。

ZERO保留原21clip并新增3clip，共24。动画只移植到原已检查的骨架/蒙皮，不改身体权重、UV、材质和贴图；青色短刃由游戏独立挂到RightHand，不焊入人物。

| Clip | 秒 | 动作意图 |
|---|---:|---|
| Idle | 2 | 持刃松弛戒备与轻微呼吸 |
| Run | .65 | 原地步态、对侧摆臂，位移由引擎控制 |
| Attack1 | .46 | 外侧引刃→第一道斜横斩→回收 |
| Attack2 | .54 | 反方向收刃→交错反斩→戒备 |
| Attack3 | .76 | 抬腕上段→下劈→低位收势 |
| Thrust | .66 | 缩肘蓄势→伸臂持刃前刺→收回 |
| Sweep | .86 | 转腰引刃→较宽横扫→回正 |
| Heavy | .90 | 上段举刃→右手上段重劈、左手平衡→重心回收 |
| DodgeAttack | .47 | 旧版闪避追击兼容clip |
| Riposte | .56 | 振刀后的短反击，区别极限闪避反击 |
| GuardCounter | .52 | 双臂防守架势中返刃 |
| SkillFollowup | .52 | 小技能后的反向跃切 |
| Dodge | .27 | 短促闪身与收臂，不添加骨骼根位移 |
| Guard | 1 | 双臂收拢、持刃架势 |
| Parry | .34 | 短促迎击动作 |
| Skill | .66 | 右手引刃释放、左臂平衡 |
| Ultimate | 1.48 | 双臂上段蓄势→向外释放→收势 |
| Feint | .28 | 小幅引刃试探，不伪造命中 |
| Hit | .25 | 轻微躯干受击 |
| Victory | 1.2 | 持刃短暂抬臂 |
| Defeat | 1 | 有限前倾、非布娃娃物理 |
| DashAttack | .42 | 普通闪避中按普攻的低位快速掠刃 |
| DodgeCounter | .62 | 真实极限闪避后新按普攻的反向上切；无独立反击按钮 |
| StaggerPunish | .88 | 敌失衡后H触发的原创上段处决派生 |

攻击clip精确采样引擎impact时间，避免命中反馈先于挥刃。角色坐标、推进、无敌、打断、判定由引擎负责，骨骼动画不偷改物理。

ORACLE：

| Clip | 秒 | 对应 |
|---|---:|---|
| Idle | 4 | 站姿与长发小幅呼吸 |
| Slash | .90 | close-slash：.70s起手→.20s出手 |
| DoubleSlash | 1.50 | double-slash：.80s与1.30s各一斩 |
| Lunge | 1.15 | lane-dash：.95s起手→.20s出手 |
| Cast | 1.30 | locked-landing：1.10s起手→.20s释放，red-wave可按整招时长缩放 |
| Recover | .90 | 独立放臂收势，可按真实恢复期缩放 |
| Stagger | 2.40 | 失衡站姿，不带深蹲布料形变 |
| Hit | .55 | 有限躯干反应 |
| Exposed | 1.40 | 旧教学版本兼容 |
| Defeat | 1 | 保守低头前倾 |

新ModelState：dash-attack / dodge-counter / stagger-punish / enemy-slash / enemy-double-slash / enemy-lunge / enemy-recover / enemy-stagger。仅新增别名与回退，不改适配器的既有状态去重、速度或精确名称优先逻辑。

自动初绑仍没有指骨、面部、布料或头发物理；肩袖极限运动与第三人称实际战斗仍需后续人工与集成验收。


## 实拍检查结果与限制

- ZERO 已检查 Heavy 的正、侧与命中视角，以及 Attack3、StaggerPunish、Thrust、Sweep、DashAttack、DodgeCounter。Heavy .21s 侧视可见刀尖在头顶之上；.34s 切到低位。Attack3/失衡追击分别是更快的上段斩。
- ORACLE 已检查 Slash .50/.70、DoubleSlash .80/1.30、Lunge .95、Cast 1.10、Recover .45、Stagger 1.20。保守动作未出现初版袖口到腰部的大幅牵拉；仍有肩袖折叠与头发/衣摆穿插，且相邻招式轮廓差异较小。
- ZERO 高举臂时原蒙皮的腋下/袖口有可见三角牵拉。为保持已确认蒙皮，本轮仅改动画，不以修改权重掩盖。此限制需要后续重拓扑/人工蒙皮处理。
- 两人没有指骨/握拳动画；手型仍张开，刀柄按 RightHand 跟随但不能称为真实握持。无面部、布料动力学或完整全身战斗表演。
- 关键帧测试不等于集成战斗/玩家验收。ORACLE 特效由引擎叠加，本检查只确认 GLB 自身动作和蒙皮边界。
- ZERO 24 clips；ORACLE 10 clips。两者 JOINTS_0、WEIGHTS_0、inverseBindMatrices 均与已检查基线完全一致，见 combat-clips-v06-validation.json。
- 最新 ZERO SHA256：4cec7782577198a75988e43bcb5aeee42e5111536b466858c01d3d9753a5be6a；ORACLE：e1c8d5608206503b250e5f0ff8cc55180b60db3ebd4a2a0cd514086dbf7aa8b8。


### 最终三招安全姿态修正（当前锁定版）
Heavy/Attack3/StaggerPunish 上臂峰值分别限制为 -1.30/-1.20/-1.35rad；由前臂折叠约 -1.5rad、手腕旋转与胸腰小转体完成竖直举刀。已真实复核三招前侧视，刀尖保留头顶以上起手，与横扫/突刺区分。旧大举臂版本袖口延伸至腰侧的长三角已压短到肘下短折片；原自动蒙皮仍有折叠。最新证据为 zero-v06-safe-{Heavy,Attack3,StaggerPunish}-{front,side}.png，旧无 safe 图片仅作历史对照。
