# V12 最终独立复审

2026-12-01。**结论：READY，限桌面Demo功能/视觉演出与chronological正式演示片的交付候选范围；未发现新的主要视觉/功能P1。** 不等于严格媒体检查全绿、主观听感通过、所有Echo自然AI均通过，或用户最终接受。

## 最终对象与实核身份

冻结`work/v11/v12-public-audio-1620`（stable=true，129文件）。本审核实核当前生产`dist/背叛算法.html` SHA256为`5767fd781b11803e4bd6c674d338e0fdb46fff62c9773a0ec8e72c80c616c64f`。

正式媒体采用`J:/app-data/betray-qa-overflow-20261201/recording-v12-take03/main-demo-actual-gameplay-chronological.mp4`，本审核实核SHA256 `e251562a0df0a662ea339ca1b196d995ce683d63b8f98fcdb42332e8a0999828`。1920×1080、30fps编码、约185.216秒，有AAC原游戏混音，无麦克风/配音。原take03片和原报告保留，不由修复片覆盖。

## 最终录像直接观察

直接检查实际菜单、七次模型对话代表帧、连续战斗顺序帧、长廊离场和真实summary，另从编码成片抽取117–121秒及179–184秒密集序列。菜单身份、NPC文本区域、战斗HUD与危险地面、出口引导和结算均可读，未见新版UI将人物主体切断或破坏已过动作/VFX。结算显示3/3、99.3秒、31次Q更新，画面中角色已进入出口长廊后再结算，未以预设结算替代过门。

recording-report真实finalGame为summary/win、tick5956、99.2667游戏秒、Boss0、权限3、位置z=-12.0401357；7次model回复和一权后公开复核有记录，U/O/P/I均实际使用。自动CDP输入在片内明确标注，不冒称真人通关。此前独立正常时钟学习实验、七基础动作、玩家VFX检查沿用各自有效证据，未因仅追加公共音效而全重测。

## 时间戳修复与strict失败项

原frame-timestamps中发现一处倒序：3167之后3168返回早约0.333484秒。原ffconcat负间隔钳为.001，会多算约0.334484秒，故**原片不作最终音画对齐接受对象**。主审核将全部6206原始JPEG按原Chrome时间戳稳定升序重建chronological片；像素不改、原音轨不换、无加速、无隐藏删暂停。timeline-repair.json保留该操作与全部原件。

直接检查chronological 117–121秒，原倒序处没有明显动作回跳，技能起手/回收连贯；179–184秒从正常跑步进入长廊、停步、summary衔接成立。独立条带`qc-independent-chronological-117.jpg`和`qc-independent-chronological-exit.jpg`在take03目录。未主观听音，因此这里只判断可见时序修复，**不声称整片音画主观同步已听审**。

`media-qc-chronological.json`中的`adequateActualCaptureRate=false`原样保留；technicalPassed不能写成true。实测平均33.506768fps，p95gap=0.1000199318秒，确实比严格0.1阈值超19.9318微秒。没有改阈值或将此项偷改绿。这个微秒级超限本身不足以证明主要可见卡顿；而maxgap0.516646秒确为明显捕获停顿，发生开战tick8，实际出现暂停提示并点击继续，不能称全程无顿。

综合顺序帧，未发现连续战斗长期冻结、大片丢失或无法理解出招的P1，因此该严格失败作为**媒体P2/捕获质量边界**保留，不直接升级为游戏演出P1。原report/QC及修复report/QC都要随交付保留。完整解码、音轨、实际出口、summary、无Runtime异常等其余条目有通过证据，不能据这些覆盖strict false。

## 公共音频与生产冷检边界

九条真实CC0 OGG接入、解码和实际攻击sample播放，依据主审核`work/v12/production-final-kenney/report.json`及归档`design/evidence-v12/FINAL_PUBLIC_AUDIO_COLD_OPEN.json`；这些是实际生产file冷检证据，非样例替代。媒体包含原游戏音轨，分块导出3436851字节成功；此前大字符串CDP超时已由独立诊断定位并以字节一致分块方案修复。

本审核**没有可用的主观音频听审**，所以不能对音色成熟度、音乐/打击声平衡、听感疲劳或整片主观同步宣布接受。非静音/无非有限值/解码通过只是技术证据。

本次另尝试独立生产file冷开两次，在首次小型DOM Runtime.evaluate阶段超时，未获得自身独立冷开通过证据，记`NOT_VERIFIED_INDEPENDENT_COLD_OPEN_TIMEOUT`。没有据此认定游戏P1，也没有伪称重新验证了九解码；沿用主审核真实passed冷检并独立实核最终HTML哈希。按主审核要求不继续重复相同超时尝试。

## 保留项与最终范围

- 肩领局部拼接/开口感P2，未见大裂口或旧巨大蒙皮尖刺。
- Echo自然完整Slash/Lunge/Delete；Audit/Seal仅隔离受控完整动画/时点通过，不冒称五Echo全自然完整执行。
- 捕获strict false、一次实际暂停与媒体P2如上，不写“全绿/全程丝滑”。
- 真人持续操作手感、手机硬件性能、主观音频听感、用户最终艺术接受仍未由本审核完成。

在这些明确边界下可交付桌面Demo及chronological演示片供用户最终验收；不以旧v1.1 READY、测试数量或概念稿反驳用户接受。GitHub发布/部署/投稿不在此报告判定范围。所有本审核额外Chrome已关闭，没有改实现或媒体原件。

## 最终发行补记：静态NPC与DEMO标签版

本补记实核最终`dist/背叛算法.html`为26018761字节，SHA256 **`fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`**。这是最终发行身份；本报告前文5767fd对应take03录制冻结，保留为历史证据身份，不混用。

对照1620冻结逐文件SHA：71个src文件相同，仅`learning-style.css`、`npc-dialogue.ts`及音频README不同；模型、音效字节与其余玩法/动作代码不变。CSS逐行实核唯一变化为菜单DEV→DEMO。已直接查看`design/evidence-v12/FINAL_STATIC_NPC_MENU.png`，左下实际DEMO标记与其余菜单布局正常。

NPC差异已逐行读取：file协议或明确`?npc=offline`初始化选择offline；打开对话只在auto且非file时探测模型状态。公开入口明确指向`play.html?npc=offline`，避免静态站无后端时的探测404；本地HTTP不带参数仍auto。后续状态回写使用当时activeMode，未改规则/模型行动验证或战斗判定。`standalone.mjs`只增加CRLF/CR→LF规范化；它使构建文本行尾稳定，不被写成重新验证全部玩法。

主审核最新生产冷检`work/v12/production-final-static-npc/report.json`及归档`FINAL_STATIC_NPC_COLD_OPEN.json`为passed，requests/errors均空，实际DEMO、offline来源、九解码及攻击sample、guide冻结、三尺寸控件证据保留。本独审读取这些真实记录并看图，**未重复既有超时冷开，也不伪称此次由我独立冷开通过**。

**既有READY在上述窄范围发行改动下承接，无新增主要P1证据。take03与chronological片拍摄的是1620冻结，绝不是本补记新HTML字节或DEMO新标签的录像。** 录像中的真实模型NPC依赖本地服务；公开静态试玩明确offline，两种运行方式不冒充彼此。前述strict capture false、肩领P2、Echo自然/受控边界及主观音频/用户最终接受仍全部保留。
