# v1.2 最终交付核对清单

2026-12-01 16:55，北京时间。已实现、程序检查、独立审核、媒体与用户接受分开记录；勾选只表示具体子项完成。HTML、源码ZIP与正式视频均已实际交付，字节/摘要/干净重建见外置`outputs/背叛算法-交付核验-v1.2.0.json`；源码ZIP保留17:30快照，后续核验补记不重包。

## 当前交付身份

- 公开源码：https://github.com/libra-sys/betray-the-algorithm ，main已有真实提交；运行代码提交`36ecfb2`。最终说明/打包提交＿＿。
- 静态试玩：https://libra-sys.github.io/betray-the-algorithm/ ，已部署；公网浏览器验收已通过（限定本次实测）。入口play.html?npc=offline，query/file初始offline且不探测API；本机普通HTTP默认auto保持不变。仅本地行为预测、表格Q-learning及离线规则NPC，不连接本机4B，不提供云端模型。魔搭静态空间现已Running，真实云端推理未部署。
- 录制冻结：`work/v11/v12-public-audio-1620`，stable=true、129文件；stable不等于所有验收完成，冻结文件未因本次文档更新而改写。
- 计划HTML：`outputs/背叛算法-完整主线-v1.2.0.html`；计划源码包：`outputs/背叛算法-源码与网页-v1.2.0.zip`；计划视频：`outputs/背叛算法-实机演示-v1.2.0.mp4`。HTML/ZIP/视频均已实际生成，摘要见外置核验记录。

## 已完成且有记录的子项

- [x] Windows最新全量207/207、build：`design/V12_FINAL_PUBLIC_AUDIO_TESTS.txt`、`design/V12_FINAL_PUBLIC_AUDIO_BUILD.txt`。
- [x] Linux全新CI：run [46608909708](https://github.com/libra-sys/betray-the-algorithm/actions/runs/46608909708)，对应`77ca53a`；npm ci、207项测试、build、artifact上传及Pages部署success。首次CI因测试偷用本地dist失败的历史保留，修复不放宽原安全断言。
- [x] V16七基础家族整合演出限定范围READY：`design/V16_INTEGRATED_PRESENTATION_REVIEW.md`；Echo按`design/V16_ECHO_SUPPLEMENT_REVIEW.md`实际覆盖范围记录，不将报告标题扩大为所有演出/主观体验通过。
- [x] 学习实验结算窄屏已修验；模拟窄屏不能代替真实手机性能。
- [x] Kenney九条CC0采样、五场景音乐/三连/duck已接入；来源与完整许可见`src/assets/audio/README.md`及`public/licenses/kenney-audio-CC0-1.0.txt`。这不等于人工听感接受。
- [x] 最新Pages部署：run46611145247 success、对应36ecfb2；公网浏览器验收已通过，报告见V12_PUBLIC_PAGES_VERIFICATION.md。
- [x] 最终静态补丁冷开：`design/evidence-v12/FINAL_STATIC_NPC_COLD_OPEN.json`及`FINAL_STATIC_NPC_MENU.png`，passed、DEMO标识、九decode/攻击sample/十控件等；不把旧HTML哈希当最终身份。
- [x] 最终生产单HTML冷开（公共音效冻结历史身份）：`design/evidence-v12/FINAL_PUBLIC_AUDIO_COLD_OPEN.json`，无HTTP/异常、九OGG真实解码、攻击sample实际播放、1366/390/844三尺寸十控件可命中。
- [x] take03真实模型及整局记录已归档：`design/evidence-v12/FINAL_REAL_MODEL_PLAYTHROUGH.json`。7次真实model，档案、承诺、1权后复核；三权/Boss0/出口z=-12.0401/summary win/HP48/31Q更新，U/O/P/I实际使用。画面明示自动CDP键盘输入，无手动advance或血量/权限/结果写入，不称真人试玩。
- [x] take03时间戳校正版已生成：185.216秒、1920×1080、30fps、游戏原声、无配音。`FINAL_TIMELINE_REPAIR.json`记录原始一次倒序，6206帧按原Chrome timestamps稳定排序，全部保留、像素未改、原音轨未替换，开场可见停顿与暂停恢复未删。
- [x] 媒体完整解码、音轨、非静音及真实离场子项已检查，见`design/evidence-v12/FINAL_MEDIA_QC.json`。**严格adequateActualCaptureRate=false、technicalPassed=false仍保留**：p95=0.1000199秒超过0.1秒阈值，未改阈值，不称整体媒体QC通过。
- [x] 代码/文档MIT与美术、第三方资产许可分开；混元网页第5.3条输出权属提供依法使用包括商用的依据，保留AI标识与权利声明，实际账户/输入授权及独立资产再许可边界不被抹除。美术未改授MIT。

## 最后待填与接受

- [x] 最终独立审核：`design/V12_FINAL_INDEPENDENT_REVIEW.md`，限定实测桌面Demo功能/视觉及chronological演示候选范围READY、无新P1；人工听感/用户接受及未自然覆盖Echo不被代替。相对录像的最终静态补丁仅DEV→DEMO、query/file离线初态与API探测选择，核心规则模型声音未改，新冷开通过。
- [x] 公网浏览器验收：最终36ecfb2/run46611145247公网浏览器验收已完成：入口launch带`?npc=offline`，data SVG favicon、菜单DEMO、模型ready且开始可用；NPC规则回复成功，API请求为空，无favicon请求/console errors；关闭通讯后实际开始进入play，devhook=false。本机`8897/?npc=offline`亦无API请求；手动切auto后status/chat均200，实际OpenAI compatible / qwen3-npc模型回复24.97秒，console0、warnings0。静态站仍不提供云端模型，真实4B证据来自本机服务。 [实际报告](design/V12_PUBLIC_PAGES_VERIFICATION.md)及五图。此项不代替未实测的整局/主观听感或云端模型服务。
- [x] 媒体严格未通过项已明确保留：adequateActualCaptureRate=false/technicalPassed=false，p95=0.1000199>0.1，开场停顿及P2记录在最终独审；限定范围READY不冒充严格QC全绿，不改阈值。
- [ ] 人工音画与声音接受：正常速度三连/Boss接触与预警、耳机/扬声器五场景差异、三连/重击/格挡/振刀/受伤可辨、duck层次＿＿；主观接受者及结论＿＿。
- [ ] 用户最终接受：范围与结论＿＿。代理测试不替代首次上手、长期手感、声音偏好或真实手机性能。
- [x] 正式HTML：`outputs/背叛算法-完整主线-v1.2.0.html`，26,018,761字节，SHA256 `fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`。
- [x] 正式源码ZIP：`outputs/背叛算法-源码与网页-v1.2.0.zip`，436,364,742字节，SHA256 `4fe59dd14cb71bbd9a7fc29c7b90acbed00955b56f9f3ac370564e8c99eeb88c`。1051条目，已解压，真实npm ci+build重建HTML摘要与最终文件完全一致。
- [x] 正式MP4已复制：`G:/ai创造者优秀/outputs/背叛算法-实机演示-v1.2.0.mp4`，147,510,427字节，SHA256 `e251562a0df0a662ea339ca1b196d995ce683d63b8f98fcdb42332e8a0999828`；chronological校正版身份与最终独审一致，严格false/P2/开场停顿保留。
- [x] 源码包安全：私有env/work/缓存/权重/影片/私钥条目0，`.env.example`恰好一次，.github及九OGG/源与公开CC0许可证齐；外置交付核验JSON已落盘，不包含密钥值。
- [x] 软件、视频与源码包摘要已实核，源包为17:30说明快照；后续Spotlight/核验状态由外置最终交付说明及核验记录补记，不悄悄改写ZIP或录像冻结。
- [x] 证据最小集：FINAL流程/QC/排序/两图在`design/evidence-v12/`；公开两站实测报告及图保留，Spotlight匿名核验JSON与五图在outputs。索引见`design/V12_DELIVERY_COMPLETION_AUDIT.md`。
- [x] 魔搭静态创空间已实际部署： https://modelscope.cn/studios/libra4869/betray-the-algorithm ，运行页 https://libra4869-betray-the-algorithm.ms.show ；API/guest为Running/public/sdkstatic，公开variables空，free无付费；space git84ebe55正常快进，26MB play.html按平台10MiB限制使用LFS上传。
- [x] 魔搭实际UI验收：魔搭canonical创空间iframe实际验收已完成（17:19–17:24）：页面Running，点击进入host/play.html?npc=offline，正式模型ready/开始可用；真实W/J使Boss4200→4178，NPC规则回复、API=[]，游戏自身无资源/API错误且无DEV hook。平台外层另有登录info401和unload PermissionsPolicy两类console错误及九warnings，独立保留，不称整个Studio零console。此项仅静态进入/攻击/规则NPC，不是云端4B或魔搭完整通关。 [报告及三图](design/V12_MODELSCOPE_PUBLIC_VERIFICATION.md)。
- 云端真实4B未部署，静态空间不包含推理；本机4B复现独立保留。本地Docker/GX10仍未验证，此项不改写为静态游戏的软件阻断。
- [x] Spotlight已发布：https://www.modelscope.cn/posts/439634 ，作者libra/profile/libra4869、日期2026-12-01；匿名HTTP200、内容/图片可访问，外置`outputs/背叛算法-手记发布核验-v1.2.0.json`及五图为证。推广浮层不是审核。
- [ ] 官网规则、截止时区与上传约束：用户网址/实核记录＿＿；评分权重仍区分用户粘贴与官网核实。
- 比赛表单由用户本人填写和提交；不代提交、不冒平台回执、不保证满分。本项目交付完成不等于用户已提交表单。

历史take02游戏真实win但整串录音导出超时，不作为正式交付视频；4MiB原/导出SHA一致是传输诊断，不冒充take02录音完整。最终take03也不因新文件可播放就豁免上述严格QC与主观接受边界。
