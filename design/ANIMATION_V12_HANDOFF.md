# V12 动作子任务交接（冻结候选，未宣告商业READY）

## 冻结对象

- ZERO：`src/assets/models/zero-combat-v12.glb`，7,223,652字节，SHA256 `f31c9ff1845b9de11add663fe56a61433a75fbff28cae661e033f09b4c8500cb`。
- ORACLE：`src/assets/models/oracle-combat-v12.glb`，7,855,392字节，SHA256 `f2e099ccff83ab0efd02890ba48a2f17641425172d9ba2c3a2ea6f8f056296f9`。
- 稳定复审副本及清单：`work/animation-v12/frozen/`。后续蒙皮/行走修复请另名候选，不覆盖此冻结证据。
- 原始运行GLB、原始E盘模型、V1.1已发布包未改。

## 动作与播放

ZERO19个战斗/协议动作、ORACLE7个攻击动作改为各自的明确姿势序列；保留其余原始剪辑与所有原始几何、节点、蒙皮、UV、材质、贴图及原始BIN前缀。生成器120Hz采样并纳入精确接触点，Float32时间去重。腿部用离线双骨IK，鞋底用原始真实蒙皮顶点校正Root Y；没有Root XZ位移，不改碰撞或攻击时钟。

J1横切：前脚28cm/后脚−10cm、髋下沉15cm并前压10cm，肩髋对扭。J2反切：髋下沉24cm，脚错位28/17cm并反胯。J3从25cm蹲压蹬起上挑，副手反向平衡。合法链阈值处保留上招收势，下一招首姿匹配；未续招才逐脚抬起归位。局部身体位移不是物理角色移动。

`src/model-adapter.ts`保持原setState接口，读取剪辑中受限的blendIn（本轮.022秒），继续依据contactTimes作分段时间映射。只读motionPhase/motionRevision用于诊断；不参与游戏决策或命中。

## 当前可检查证据

- `work/animation-v12/evidence/zero-ordered-contact-sheet.png`：J1/J2/J3，每行准备/接触/余势；实际WebGL骨骼输出，非完整实战。
- `work/animation-v12/evidence/oracle-ordered-contact-sheet.png`：七招同序列；实际WebGL骨骼输出。
- `zero-frozen-ordered-reel.mp4`（363帧/6.033秒，匹配冻结ZERO）和`oracle-ordered-reel.mp4`：角色动作检视，真实requestAnimationFrame播放，CDP帧与原始时间戳编码；未插帧。不代表完整实战。
- `mainline-connected-j.mp4`：8897实际主线正常时钟，真实J按键在收势窗口三次输入。与同名目录`samples.json`核对：Attack1→Attack2→Attack3，中途无Idle，HP120→120；此流程没有使用manual/advance/夹具。
- `mainline-held-j.mp4`：实际主线按住J，第一轮连招成立；后续真实Boss命中切Hit，不伪装为无伤不断连。该视频早于最终腰腿加强，仅作输入/切换回归证据。
- 初次`mainline-tap-j.mp4`第二次输入偏晚，有Idle后才接J2，明确不是无缝链证明。

## 验证边界

冻结校验脚本已复核原始几何/蒙皮/节点/贴图及BIN前缀逐项一致、所有动画输入严格递增且输入输出数量配对。adapter变更时TS检查通过；最后并发复查整仓TS被他方新文件`src/combat-vfx-authored.ts:37`未使用的DIRECTION_MARK阻挡(TS6133)，已通知父任务修复，不能以此前结果代替当前整仓检查。adapter/locomotion/grounding及V12定时诊断共24项针对测试通过。

`zero-rig-audit.json`、`oracle-rig-audit.json`是60Hz源剪辑真实蒙皮鞋底采样；它不等价于实际四方向行走、转向或人体自然性验收。实际主线短片只证明指定J链流程，不证明完整通关。

## 当前已发现的模型质量问题

只读核查：ZERO65039顶点/18骨，ORACLE79901顶点/21骨；没有非法权重，权重和误差在5e−8内。显著双骨以上影响比例分别47.5%、73.7%，双肘双膝存在混合区，因此不能说“没骨骼/完全没有权重”。

但相连三角网格的权重硬跳变明显：权重L1差>1.4的边，ZERO1282、ORACLE3080；ZERO主要在肩/脊柱与胯/腿；ORACLE左右胯腿590/582条，还有HairTip/Hips122、HairMid/Hips77条，提示空间自动分配串骨候选。ORACLE衣摆小腿附近实际有扇形尖片，ZERO深蹲时袖肘有硬折。硬质附件单骨并非必错；数值仅定位，应结合区域可视化与屈伸画面修复。没有为追求测试通过修改这些权重；冻结候选保留原蒙皮。

因此本轮不能整体宣告READY：还需父任务行走/转向修复、蒙皮候选修复、正侧背全身实机观察及独立质量审核。

结构补充：两角色均1mesh/1primitive/1material/1skin；无锁骨、手指及独立衣摆骨。ORACLE仅多HairRoot/Mid/Tip三骨。连续人体不必按肢段拆块，但服装/头发区域的蒙皮归属及肩带自由度需要真实修复，不能靠增加剪辑掩盖。
