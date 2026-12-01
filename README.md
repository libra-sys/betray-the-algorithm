# 背叛算法 · 第零号裁决庭

**BETRAY THE ALGORITHM** 是在浏览器运行的第三人称3D动作短篇：留下习惯，让先知锁定预测，再改变行动，用真实命中的反证撤回它对你的裁决权。

当前版本 **1.2.0**。单场地、单Boss、完整短篇主线。最终整合验收以独立报告为准，不承诺比赛评分。源码main已公开，GitHub Pages静态试玩已发布；公网浏览器验收已通过（限定本次实测），魔搭静态空间已Running，未部署云端真实模型，尚未正式投稿。

## 试玩与运行

[魔搭创空间](https://modelscope.cn/studios/libra4869/betray-the-algorithm) · [魔搭开发者实践手记](https://www.modelscope.cn/posts/439634)。创空间已实际检查人物加载、进入战斗、攻击与离线角色回复；手记已发布并通过匿名阅读和两张配图检查。

[浏览器静态试玩](https://libra-sys.github.io/betray-the-algorithm/) · [公开源码](https://github.com/libra-sys/betray-the-algorithm)。入口使用`play.html?npc=offline`，初始离线且不探测API；file双击亦同。本机普通HTTP默认auto不变。静态页仅运行本地算法和离线规则NPC，不连接访客本机4B，也不提供云端真实模型。Pages已部署，公网浏览器验收已通过（限定本次实测）。

完整安装、独立HTML、本地4B、离线模式和操作说明见 [中文运行说明](START_HERE.zh-CN.md)。源码构建/HTTP服务需要 Node.js 22.12+；直接试玩无需安装Node。

```powershell
npm.cmd ci
npm.cmd run dev -- --port 8897 --strictPort
```

打开 http://127.0.0.1:8897 。未配置推理服务时，NPC明确使用离线规则对话。

```powershell
npm.cmd test
npm.cmd run build
```

构建后 dist/背叛算法.html 内嵌资源，可直接用桌面Chrome/Edge打开；需要WebGL2。独立HTML不包含推理服务，使用离线规则NPC；战斗行为预测与表格Q-learning仍运行。HTTP生产服务和模型接入见运行说明。

## 怎样完成主线

1. 在录痕区域用实际行动留下习惯，观察先知锁定的预测和地面预警。
2. 锁定后改变策略，让反制落空，取得反证。
3. 用反证回写或终式实际命中，逐层达到核心护盾门槛并撤回三份权限。
4. 击破核心后，沿庭后亮线实际走过出口进入结算。

| 操作 | 功能 |
|---|---|
| WASD / 方向键；右键拖动；滚轮 | 移动；转镜头；缩放 |
| J；H / 按住后松开H | 三连普攻；重击 / 蓄力，支持J-H、J-J-H派生 |
| K / 空格；F；按住G；L | 闪避；振刀；防守；佯攻 |
| U；O；P；I | 录痕；断链；反证回写；终式 |
| Esc | 暂停 / 关闭当前阅读界面 |

极限闪避后再按J、成功振刀后再按J、防守后J/H等派生由实际战斗状态触发。另有150秒学习实验，区分训练与冻结测试；更多样经历不保证后测成绩提升。

## AI实际参与什么

战斗使用近期行为概率与表格Q-learning调整反制倾向，提前锁定方案，不读取未来输入。聊天可选本地Qwen3-4B-Instruct-2507，经服务端兼容接口调用；角色记忆、信任、警戒和当前战局参与生成，模型只提议行动，独立规则校验后才改变世界。

ZERO记录承诺，档案员交付证言，ORACLE在实际撤权后接受公开复核。聊天不能跳过三权、核心击破和真实出口。模型失败或超时明确回退离线。权重不随源码分发，复现见 [本地4B说明](docs/LOCAL_QWEN4B_REPRODUCE.md)。

## 验证与限制

- [评分证据](design/contest-20261201/SCORE_EVIDENCE.md) · [创作手记](design/contest-20261201/CREATION_DIARY.md) · [AI证据](design/evidence-v12/NPC_EVIDENCE.md)
- [独立质量审核与历史](design/COMMERCIAL_DEMO_REVIEW.md) · [V16演出复审](design/V16_INTEGRATED_PRESENTATION_REVIEW.md) · [真实按键派生检查](design/V12_REAL_DEFENSE_BRANCHES.md)
- 自动按键、程序检查、浏览器画面、独立演出审核与真人体验分别记录。肩领局部接缝为已知P2；未实现指骨、面部与真实布料物理。真实手机硬件、GX10、Docker容器和魔搭云推理未部署（静态创空间已Running）；Pages部署已成功，公网浏览器验收正在进行。
- 先前开发记录保存在 [历史README](docs/README_HISTORY_V11_V14.md)，不作为当前版本接受。

## 当前证据与交付边界

运行代码提交`36ecfb2`，最新Pages Actions [46611145247](https://github.com/libra-sys/betray-the-algorithm/actions/runs/46611145247)成功；此前Linux全新安装、207项测试、构建与部署已有通过记录。最终take03时间戳校正版185.216秒、1080p30，保留原声且无配音；7次真实模型回复，三权、Boss0、真正离场并结算win。它是明示自动输入验证，不是真人试玩。

[最终流程](design/evidence-v12/FINAL_REAL_MODEL_PLAYTHROUGH.json)、[媒体QC](design/evidence-v12/FINAL_MEDIA_QC.json)与[时间轴排序说明](design/evidence-v12/FINAL_TIMELINE_REPAIR.json)分别记录。6206原始帧全部按原时间戳重排，原音轨保留；一次开场停顿与暂停恢复仍可见。严格采集间隔项仍false：p95=0.1000199秒超过0.1秒阈值，未改阈值，媒体QC不称全通过。[最终独审](design/V12_FINAL_INDEPENDENT_REVIEW.md)已在实测桌面Demo/视频范围READY、无新P1；严格媒体false和P2保留，人工听感与用户接受未确认。

MP4已正式复制为`outputs/背叛算法-实机演示-v1.2.0.mp4`；HTML和源码ZIP已实际复制/打包。文件名、最终摘要及交付项见[最终交付清单](FINAL_DELIVERY_CHECKLIST.md)，不把计划写成已交付。

最新HTML为26,018,761字节，SHA256 `fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`；[最终静态冷开](design/evidence-v12/FINAL_STATIC_NPC_COLD_OPEN.json)通过。相对录像仅菜单DEV→DEMO及静态选择/探测补丁，核心规则、模型、声音不变。正式视频SHA256 `e251562a0df0a662ea339ca1b196d995ce683d63b8f98fcdb42332e8a0999828`，147,510,427字节。

## 许可

自编代码和文档采用 [MIT](LICENSE)。**MIT不覆盖全部角色、插画和第三方资产。** 用户提供的腾讯混元3D角色、AI插画、Quaternius CC0重定向动作和依赖分别见 [资产权利说明](docs/ASSET_RIGHTS.md)。权重和推理引擎遵循各自许可。商业游戏仅作分析参考，不分发其动作或美术文件。


最终36ecfb2/run46611145247公网浏览器验收已完成：入口launch带`?npc=offline`，data SVG favicon、菜单DEMO、模型ready且开始可用；NPC规则回复成功，API请求为空，无favicon请求/console errors；关闭通讯后实际开始进入play，devhook=false。本机`8897/?npc=offline`亦无API请求；手动切auto后status/chat均200，实际OpenAI compatible / qwen3-npc模型回复24.97秒，console0、warnings0。静态站仍不提供云端模型，真实4B证据来自本机服务。 证据见[最终公网与本机模式验收](design/V12_PUBLIC_PAGES_VERIFICATION.md)及对应五图；不扩展为云端4B上线或人工主观接受。


魔搭静态创空间现已实际部署：空间 https://modelscope.cn/studios/libra4869/betray-the-algorithm ，运行页 https://libra4869-betray-the-algorithm.ms.show 。API与访客页确认Running/public/sdkstatic，公开variables为空，free资源、未选择付费；真实canonical iframe进入/攻击/NPC验收已通过；游戏自身无错误，平台外层401及PermissionsPolicy告警另列。静态站仍只有本地算法和离线规则NPC，无云端4B，本机真实4B需单独启动。 平台实测拒绝非LFS文件超过10MiB；26MB play.html已通过Git LFS上传，space git提交84ebe55正常快进保留初始化历史，不能沿用旧100MB假设。Spotlight已发布：https://www.modelscope.cn/posts/439634 ，匿名核验通过；比赛表单由用户自行提交。


魔搭canonical创空间iframe实际验收已完成（17:19–17:24）：页面Running，点击进入host/play.html?npc=offline，正式模型ready/开始可用；真实W/J使Boss4200→4178，NPC规则回复、API=[]，游戏自身无资源/API错误且无DEV hook。平台外层另有登录info401和unload PermissionsPolicy两类console错误及九warnings，独立保留，不称整个Studio零console。此项仅静态进入/攻击/规则NPC，不是云端4B或魔搭完整通关。 见[魔搭canonical公开运行验收](design/V12_MODELSCOPE_PUBLIC_VERIFICATION.md)及三图。


最终交付补记：HTML、完整源码ZIP、原声无配音MP4均已实际交付；源码ZIP1051条目安全核验通过，九条Kenney音效和许可证齐，全新解压目录真实npm ci+build后HTML SHA与最终fbe8…7fb2完全一致。Spotlight手记已真实发布：https://www.modelscope.cn/posts/439634 ，作者libra（profile/libra4869）、2026-12-01，匿名可访问及图片核验通过；初始推广浮层不是审核状态。比赛表单由用户本人填写提交，本项目不代提交、不冒回执、不保证评分。已交源码ZIP保留17:30快照，不因后续手记与核验补记而重包；以外置交付核验和最终说明记录后续完成状态。
