# 评分与专项证据清单

证据快照：2026-12-01 16:55；评分依据为用户粘贴内容，未独立核实官方页面。分值是权重，不是自评分。

截至2026-12-01 16:55（北京时间）：桌面Demo实现与限定范围最终独审已完成，结论READY、实测范围无新P1；人工听感与用户最终接受未确认，不把它们冒充已完成。运行代码提交`36ecfb2`已公开，Pages run `46611145247`成功。源码：https://github.com/libra-sys/betray-the-algorithm ；静态试玩：https://libra-sys.github.io/betray-the-algorithm/ 。入口使用`play.html?npc=offline`：query/file初始离线且不探测API，本机普通HTTP默认auto保持不变。公网浏览器最终验收已通过（限定本次实测）；魔搭静态空间已Running且canonical iframe实测通过，静态页不提供云端4B。

最终HTML为26,018,761字节，SHA256 `fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`；最终冷开见`design/evidence-v12/FINAL_STATIC_NPC_COLD_OPEN.json`及MENU图，DEMO标识、九OGG解码/实际攻击sample与三尺寸十控件等passed。相对take03录像只改菜单DEV→DEMO和静态入口选择/探测；核心规则、模型与声音未改，继承对应有效证据，不把旧HTML哈希当新包身份。

校正视频已正式复制为`outputs/背叛算法-实机演示-v1.2.0.mp4`，147,510,427字节、SHA256 `e251562a0df0a662ea339ca1b196d995ce683d63b8f98fcdb42332e8a0999828`；185.216秒1080p30、原声无配音。七次真实model、档案/承诺/一权后复核、三权/Boss0/出口z=-12.0401/summary win、HP48、31Q更新，U/O/P/I均实际使用。全部6206原帧按原timestamps稳定重排，原音轨保留；一次开场可见停顿与暂停恢复、严格采集间隔false及P2保留：p95=0.1000199秒超过0.1秒，未改阈值，technicalPassed仍false，不称媒体QC全绿。正式HTML/源码ZIP尚未复制打包，文件摘要与最终文档commit由主负责人填入；尚未正式投稿。详细待交付项见[最终交付清单](../../FINAL_DELIVERY_CHECKLIST.md)。

| 项目 | 权重 | 当前可据实陈述 | 当前缺口 / 提交前证据 |
|---|---:|---|---|
| 可玩性 | 30 | 第三人称动作短篇，普攻、重击、闪避、防守、反证、撤权、真实离场；保留表格Q-learning战斗。历史v1.1有真实自动输入通关录像；当前最终take03完成7次真实模型回复及三权、复核与实际离场；v13b联调证据另行保留。 | V16七基础整合演出限定范围READY；Echo补证、最终限定范围独审READY，人工手感/听感未确认。take03校正版已复制为正式视频，最终独审限定范围READY，旧录像不能代表新冻结。 |
| AI运用 | 25 | ZERO、ORACLE、ARCHIVIST三角色；持久对话/关系，trust、alert、pressure可量化；模型提议经独立规则验证，再写入世界档案。 | 1.5B语义失败保留；Qwen3-4B-Instruct-2507 Q4_K_M CPU实际6组API语义及UI规则闭环通过，见real-model-responses.json与real-model-ui-results.json；最终take03在真实1权后复核并通关，见FINAL_REAL_MODEL_PLAYTHROUGH.json；正式ZIP/HTML复制身份待最后核对。 |
| 完成度 | 20 | 主线、胜败、重开、设置与服务端已有实现；NPC实际界面和回调检查存在。 | 最新207/207全量程序检查与build通过；新音频及Kenney九条CC0已接入，冷开passed；主观接受pending；最终限定范围独审READY；魔搭真实模型部署、HTML/ZIP打包与正式投稿另记。 |
| 创意呈现 | 15 | 用“让预测成立，再以行为反证”的战斗机制表达算法与自主；聊天改变证言、复核与承诺，动作与聊天并存。 | 新UI桌面取样已通过；390说明暂停已独审通过，844横屏十动作已修并生产冷开通过，学习实验结算窄屏已修验；V16限定演出复审通过不覆盖全部Echo和最终整局。用真实过程演示而非仅概念图。 |
| 创作手记 | 10 | 有失败、用户拒收、蒙皮修正与真实模型失败记录，见同目录手记。 | 补最终修正结果与个人实际分工；不填写虚构工具体验或尚未完成结果。 |

## AI NPC专项硬指标

| 硬指标 | 实现/证据位置 | 证据边界 |
|---|---|---|
| 角色记忆 + 游戏状态参与自主决策 | src/npc-memory.ts、src/npc-dialogue.ts、src/court-dossier.ts；server/npc-dialogue.mjs；work/npc-v12-fast | 刷新保留角色历史，重开不重放世界标记；4B特定情境语义和UI闭环已通过；最终take03自然完整功能流程已归档；正式包身份与人工接受待最后核对。 |
| 可量化角色状态 | trust / alert / pressure及界面 | 补冻结版三角色状态前后截图与实际输入。 |
| 规则校验后实际行动影响进程 | 模型提议→独立validate→court-dossier；证言终端、公开复核结局、自主承诺 | 早期actual-game-results.json高权限路径用DEV fixture，仅作接线验证；work/natural-npc-v14/report.json已在正常时钟实际取得一权后由真实模型提议复核、经规则执行，并最终三权实际离场。最终新候选仍需复验。 |
| 获奖开源 | 源码main已公开：https://github.com/libra-sys/betray-the-algorithm ；运行代码提交36ecfb2 | 混元网页第5.3条输出权属已核，提供依法商业使用依据；须保留AI标识/声明，实际账户与输入授权、独立资产再许可另核，不能将美术宣称MIT。 |

## 推荐最终演示顺序

1. 展示模型来源与服务状态，选角色，输入真实问题，看到状态/记忆变化。
2. 展示一次前提不满足的行动被规则拒绝，不能靠一句聊天越权通关。
3. 实际战斗取得前提，再让角色提议并执行行动；展示终端/档案或结局变化。
4. 刷新证明角色记忆保留；重开证明旧世界行动不自动重放。
5. 正常速度展示连续三连、Boss连招与最终离场。标明自动输入或人工操作。

GX10本地三角色只是推荐示例，不是本项目已验证设备。设备型号、GPU/内存和性能 pending。




## 正常输入完整链路更新

自然完整功能链路已通过：work/natural-npc-v14/report.json记录正常时钟、真实CDP键盘与三角色qwen3-npc对话，无fixture、手动advance、HP/权限/结果写入。档案线索与ZERO承诺生效；实际取得1权（tick652）后，模型提议accept_review，经规则校验写入world=true；最终3权、Boss0、HP88、27次Q更新，tick5523约92.0游戏秒实际走到出口z=-12.04786，进入公开复核结局，无浏览器异常。墙时116.409秒，含聊天及一次环境stall暂停，tick1792实际点击继续；这是可见计划自动操作，不能称为真人试玩、无人值守连续无顿。该证据对应v13b表现的功能链路，不替代V16限定审核、Echo补证或16:20冻结包复验。





最终36ecfb2/run46611145247公网浏览器验收已完成：入口launch带`?npc=offline`，data SVG favicon、菜单DEMO、模型ready且开始可用；NPC规则回复成功，API请求为空，无favicon请求/console errors；关闭通讯后实际开始进入play，devhook=false。本机`8897/?npc=offline`亦无API请求；手动切auto后status/chat均200，实际OpenAI compatible / qwen3-npc模型回复24.97秒，console0、warnings0。静态站仍不提供云端模型，真实4B证据来自本机服务。 证据见[最终公网与本机模式验收](../V12_PUBLIC_PAGES_VERIFICATION.md)及对应五图；不扩展为云端4B上线或人工主观接受。


魔搭静态创空间现已实际部署：空间 https://modelscope.cn/studios/libra4869/betray-the-algorithm ，运行页 https://libra4869-betray-the-algorithm.ms.show 。API与访客页确认Running/public/sdkstatic，公开variables为空，free资源、未选择付费；真实canonical iframe进入/攻击/NPC验收已通过；游戏自身无错误，平台外层401及PermissionsPolicy告警另列。静态站仍只有本地算法和离线规则NPC，无云端4B，本机真实4B需单独启动。 平台实测拒绝非LFS文件超过10MiB；26MB play.html已通过Git LFS上传，space git提交84ebe55正常快进保留初始化历史，不能沿用旧100MB假设。Spotlight手记已获用户授权协助发布，但尚未发布，无文章URL；正式投稿未完成。


魔搭canonical创空间iframe实际验收已完成（17:19–17:24）：页面Running，点击进入host/play.html?npc=offline，正式模型ready/开始可用；真实W/J使Boss4200→4178，NPC规则回复、API=[]，游戏自身无资源/API错误且无DEV hook。平台外层另有登录info401和unload PermissionsPolicy两类console错误及九warnings，独立保留，不称整个Studio零console。此项仅静态进入/攻击/规则NPC，不是云端4B或魔搭完整通关。 见[魔搭canonical公开运行验收](../V12_MODELSCOPE_PUBLIC_VERIFICATION.md)及三图。
