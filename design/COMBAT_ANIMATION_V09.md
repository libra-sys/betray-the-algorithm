# v0.9 动作专项修订：实际三连与ORACLE

依据商业Demo专项独审P1-03，不将clip切换或测试通过等同于动作可读性验收。本轮只更改动画数据及模型播放混合，不修改战斗输入、判定、伤害、主界面或视图代码。

## 实际变更

- ZERO Attack1：右肩先向外蓄势，胸髋反扭，持刀手腕横转后跨身横切，左臂保持平衡，膝脚与髋部产生轻微移重。
- ZERO Attack2：从反侧蓄势向相反方向切回，胸髋反向，持刀手的横向轨迹和刀向与第一段区分。
- ZERO Attack3：抬刀建立竖向轮廓，前脚承重、膝弯、胸腰前俯后下切；恢复阶段保留一段低重心后回收。
- 峰值对齐真实接触归一化位置：Attack1=.12/.46，Attack2=.16/.54，Attack3=.24/.76。GLB时间轴额外包含精确接触采样。
- ORACLE：增强Hit的快速胸肩后仰与小幅退重，增强Slash/DoubleSlash的胸腰转动及左右手轨迹、Lunge的前俯。长袖角色前臂保持较保守范围，不借此重新绑定长袖与头发。
- `model-adapter.ts`轻击混合改为.04s、Hit混合.025s，其余.1s；原.14s混合会覆盖第一式.12s起手的主要姿态。

ORACLE在敌招播放中的独立受击层由视图负责另行接线，本次GLB修订不伪称已经单独解决所有受击优先级问题。

## 保真与可复现

输入为修订前实际bundled模型，备份保存在：

- `work/combat-animation-baseline/zero-rigged.glb`
- `work/combat-animation-baseline/oracle-rigged.glb`

脚本：`scripts/refine-combat-animation.mjs`。复现到独立输出：

```powershell
node scripts/refine-combat-animation.mjs zero work/combat-animation-baseline/zero-rigged.glb work/zero-motion-v09.glb
node scripts/refine-combat-animation.mjs oracle work/combat-animation-baseline/oracle-rigged.glb work/oracle-motion-v09.glb
```

候选经姿态查看后已复制至`src/assets/models/zero-rigged.glb`及`oracle-rigged.glb`。用户E盘原始GLB未被修改。脚本只追加动画轨道及版本元数据，不重绑、不修改原node/skin/mesh/material/image结构，原始BIN字节完整保留；原24个ZERO及10个ORACLE片段全部保留，未改片段继续使用原轨道。

`design/ANIMATION_V09_PRESERVATION.json`记录备份模型的几何属性、索引、JOINTS/WEIGHTS、节点与皮肤结构、三张嵌入JPEG的SHA256；独立测试核对当前bundled结果，不降低原2K、蒙皮、有限值和预算要求。当前ZERO 6,472,224字节，ORACLE 7,412,220字节，均低于8MiB。

## 实际浏览器姿态证据

在正式dev入口`http://127.0.0.1:8877/`加载实际bundled模型，正常时钟、`manual(false)`，真实按住键盘J。另注册RAF观察者，在渲染完成的同一帧导出canvas图像；没有暂停在伪造姿态，也没有批量跳tick制造截图。

有效逐帧状态记录：`design/MOTION_V09_LIVE.json`。有效图片：

| 图片 | 真实tick | 实际阶段 |
|---|---:|---|
| `design/visuals/motion-v09-main-a1-contact.png` | 9 | light1 active，.133s |
| `design/visuals/motion-v09-main-a2-contact.png` | 33 | light2 active，.167s |
| `design/visuals/motion-v09-main-a3-pre.png` | 58 | light3 startup，.150s |
| `design/visuals/motion-v09-main-a3-contact.png` | 64 | light3 active，.250s |
| `design/visuals/motion-v09-main-a3-recover.png` | 76 | light3 recovery，.450s |

已逐图检查：横切与反向切的刀向／肩部轮廓不同；第三式前摇刀向上，接触后向下并有前俯承重，恢复保留较低重心。样本未见明显袖口爆裂尖刺或脸／贴图变化。ORACLE真实敌招另采`motion-v09-oracle-pre/first/second.png`，分别为突刺预备、突刺执行、之后二连第二击，可见前俯与反向胸肩变化；这些是不同实际招式帧，不应拼称同一招的完整连续片段。

早期work目录候选截图仅为调试，正式复验优先使用上述带独立快照状态的design图片；不能只看activeClip名下结论。

## 检查与剩余边界

- 两项原资产契约、两项动画保真契约、八项model-adapter定向测试通过；TypeScript检查通过。本轮没有重复全量测试或产出新生产包，最终构建由集成流程负责。
- 本轮确认实际运行姿态与轮廓已经变化，不代表商业动作审美已获独立认可。刀刃与接触目标的观感、长袖在其他角度的穿插、人物全招式表现及最后生产包仍应由独立复审判断。
- 本次未新增第三方动画资源；原始用户模型的来源边界不变，修订动画为本项目脚本创作。
