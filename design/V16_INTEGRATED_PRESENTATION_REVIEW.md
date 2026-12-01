# V16 整合演出独立复审

2026-12-01 15:40，北京时间。审核者只读，未参与实现。**结论：READY（本次冻结的整合演出审核范围）；未发现阻止公开Demo演出的P1。** 用户最终主观接受、原声听感、性能、完整离场录像和未实际观察的Echo片段不被此结论代替。

## 候选身份

冻结：`work/v11/v16-family-candidate-1523`，manifest stable=true、116文件。实际默认导入`oracle-combat-v16-seamcut.glb`；清单和实文件SHA256均为`398c50cc9b1a01aa631653e2cea0518b31095967daffb784b30422d4bd325a5a`，7389544字节。主审核早先消息引用3508974旧制作哈希，已核实并由主审核明确纠正；本次始终录同一个398c冻结，没有换包。

## 正常实机证据

双模型ready后正常时钟、真实键盘与鼠标；没有fixture、advance、改生命/能量/权限/位置/随机种子或强制Boss计划。各组全新独立Chrome profile。证据根目录：

`C:/Users/吴海睿/.codex/visualizations/2026/11/30/01a22b96-6762-78c2-8dfc-f9694214642a/`

- `independent-v16-natural`：正常键盘pilot，3113原始连续帧、states/meta、natural.mp4；30自然计划，tick5901时已取得3权限、Boss0、result win。仅作为战斗呈现，不冒充真人通关或完整离场验收。
- `independent-v16-close`：无G遮挡站定自然承受，1331连续帧，覆盖近身全身动作、受击、Recover与肩领接缝；没有强制招式。
- `independent-v16-guard`：自然防守补充，4477帧；到tick1704失败后剩余画面为结算，不把结算静帧当有效动作覆盖。
- `independent-v16-remote`：4.6–5.8m自然移动/真实K避险、零攻击，2692帧；自然抽到稀有两类，但其默认镜头部分Boss在画面外，因此只用于计划/预警证据，不放行身体质量。
- `independent-v16-remote-camera`：重开新局、同类自然远距策略，使用游戏支持的真实滚轮拉远和右键朝Boss旋转，2691连续帧；SealArchive及DoubleInquiry身体在画面内，未改渲染/计划。两类对应seal/inquiry-sheet.jpg为真实顺序帧辅助条带。

所有原始帧、时间戳、状态和正常时间轴MP4分组保留；浏览器异常为空。帧与状态通过绝对时间匹配，条带附近允许约一个状态采样间隔偏差。观察主要为实际流程、连续原始帧及密集条带，不冒称真人持续实时音画与主观手感验收。

## 七家族自然覆盖与身体阅读

近身轮有：Lunge id1起90、实际contact147；DoubleSlash id2起249、contacts297/327各8伤；AuditCast id3起429、contact495；SlashEcho id4起597、contacts639/669；DeleteLine id6起951、contact1029。关键原帧与条带见close目录lunge/landing/slash-echo/delete-sheet.jpg。上述接触均独立核实际combatLog，不仅列预定hits。

Lunge有前倾/送肩/屈膝与回收；落印有举手、明显躯干下压及后续稳定；Delete从错脚蓄势到躯干旋转和低位压重心再释放，身体轮廓已能承载出招。Slash/Echo可读出躯干送拳、收回准备与下一次方向变化。v15已通过Double在v16仍保持错脚、侧转、第一击回收再反向送肩，未见退回直立摆腕。Recover回到稳定拳架，再接正常Walk；没有以大光效替代这些身体变化。

远距旋镜头轮：frost-seal id12起1929、实际enemy-strike2001（正常避开0伤），activeClip=SealArchive；shock-seal id31起5157，actual enemy-strike5229及5265（均正常避开0伤），activeClip=DoubleInquiry持续至2.0416667秒，然后Recover。原帧约938–1023、2535–2637及条带覆盖。Seal有抬臂、躯干转向及释放下沉；Inquiry两次指向/回收可从身体而非只靠地面圈读出，支撑与重心没有回到旧僵直木桩问题。危险区在身体与技能旁可见，第二个落点与第二次出手没有吞掉。

因此七基础家族均有自然AI实际计划、实际执行和身体可见的审核证据；未用孤立模型viewer替代。

## Echo覆盖边界

完整自然覆盖SlashEcho：近身id4的两次actual contacts639/669。自然pilot还观察DeleteLineEcho（id30起5465，第一实际contact5543）；第二预定5573前被玩家反击/后续动作中断，日志没有30:1，**不能声称完整第二击已自然验收**。

LungeEcho/AuditCastEcho/SealArchiveEcho本轮未自然观察，不写已通过全部五Echo。它们的制作/规则检查不能替代实机，但本任务要求“Echo可观察部分”，当前演出READY限定为上述已观察部分；若交付声明要求五Echo逐个完整实机接受，仍须补齐这些明确缺口。本次没有创建受控姿势来填补自然证据。

## 蒙皮、受击与整合回归

**P2：Delete肩领局部黑白拼接/开口感仍可见。** 默认近身tick1027、原帧995（close目录）抬肩时局部不如周围连续；但未出现贯穿场景尖刺、大面积裂开或身体轮廓崩坏。该处在正常整体尺度可见为小区域瑕疵，列P2，未构成阻止本轮公开Demo演出的P1；不把制作“零伸长”数值当豁免。

本次观察范围未见旧巨大衣摆刺。ZERO的实际JJJ、移动转向、受击和恢复有连续上下文；自然pilot包含多次步态与闪避/反击，近身轮实际受击后恢复没有卡死。其已有动作与VFX通过项未因本次换Boss产生明显回归。未重复全套学习实验、NPC或原声验收，也不把未量测足底锁定写成全部滑步已消失。

## 最终边界与资源

本报告允许主审核在保留P2与Echo覆盖边界的前提下继续最终演出录像；不宣称AAA、不代表所有功能/设备或用户已经接受。新UI若另有改动需由对应审核覆盖，本冻结不受HMR变化影响。

审核已停止取证，自有Chrome均退出，独立8953已关闭。

## Echo补验更新（16:03）

独立补验见`design/V16_ECHO_SUPPLEMENT_REVIEW.md`：LungeEcho及DeleteLineEcho第二实际执行已自然覆盖；AuditCastEcho/SealArchiveEcho完整动画和准确时点只在隔离受控呈现中验证，不冒称自然AI。三类自然完整、两类受控完整，未见新P1，用户最终接受仍保留。
