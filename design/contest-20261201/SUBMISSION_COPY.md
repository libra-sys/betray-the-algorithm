# 提交页文字草稿

以下为v1.2提交文案草稿，最终文件摘要与链接在冻结后填写。源码main已公开、GitHub Pages静态试玩已部署；GitHub Pages浏览器验收已通过限定实测，魔搭静态空间已Running，未部署云端真实模型、尚未正式投稿。

截至2026-12-01 16:55（北京时间）：桌面Demo实现与限定范围最终独审已完成，结论READY、实测范围无新P1；人工听感与用户最终接受未确认，不把它们冒充已完成。运行代码提交`36ecfb2`已公开，Pages run `46611145247`成功。源码：https://github.com/libra-sys/betray-the-algorithm ；静态试玩：https://libra-sys.github.io/betray-the-algorithm/ 。入口使用`play.html?npc=offline`：query/file初始离线且不探测API，本机普通HTTP默认auto保持不变。公网浏览器最终验收结论尚待单独记录；魔搭静态空间已Running（UI验收待报告），静态页不提供云端4B。

最终HTML为26,018,761字节，SHA256 `fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`；最终冷开见`design/evidence-v12/FINAL_STATIC_NPC_COLD_OPEN.json`及MENU图，DEMO标识、九OGG解码/实际攻击sample与三尺寸十控件等passed。相对take03录像只改菜单DEV→DEMO和静态入口选择/探测；核心规则、模型与声音未改，继承对应有效证据，不把旧HTML哈希当新包身份。

校正视频已正式复制为`outputs/背叛算法-实机演示-v1.2.0.mp4`，147,510,427字节、SHA256 `e251562a0df0a662ea339ca1b196d995ce683d63b8f98fcdb42332e8a0999828`；185.216秒1080p30、原声无配音。七次真实model、档案/承诺/一权后复核、三权/Boss0/出口z=-12.0401/summary win、HP48、31Q更新，U/O/P/I均实际使用。全部6206原帧按原timestamps稳定重排，原音轨保留；一次开场可见停顿与暂停恢复、严格采集间隔false及P2保留：p95=0.1000199秒超过0.1秒，未改阈值，technicalPassed仍false，不称媒体QC全绿。正式HTML/源码ZIP已交付，最终字节/摘要与干净重建见外置交付核验记录；尚未正式投稿。

## 作品简介

《背叛算法·第零号裁决庭》是一款第三人称3D动作短篇。实验体ZERO被系统判定为“不可泛化”，她必须在学习型裁决者ORACLE的反制中夺回自主权。玩家先留下习惯，让先知冻结预测，再以真实行为改变取得反证；反证回写实际命中才能撤权，收回三权、击破核心并走过出口才算完成主线。

零、先知与档案员也可以交流。三人分别保留关系、对话和记忆，结合当前游戏状态提出承诺、档案证言或公开复核申请。行动经过独立规则核验后才改变真实场景和结局分支，聊天不能直接扣血、发权或跳过战斗。

## 操作与角色互动

WASD移动，右键拖动调整镜头；J普攻，H重击或蓄力，K/空格闪避，F振刀，G防守，L佯攻。U记录真实行为，预测锁定后改变行为，让整套反制落空以取得反证。P回写或I终式实际命中才能消费合格凭证并撤权，O提供断链场。三权与核心条件满足后，沿庭后亮线亲自穿过出口。

通过菜单或战斗中的“角色交流”打开通讯，期间战斗暂停。ZERO记录自主选择承诺；ARCHIVIST在信任和警戒合格时交付档案证言并点亮终端；ORACLE在已有证言、真实撤权和足够信任时接受复核提议，真正离场后形成公开复核结局。重开清空本局世界标记，角色记忆不会自动重放行动。

## AI运用

战斗层使用实际表格Q-learning更新反制倾向，近期行为频率提供可观察的预测；它不读取未来输入，也不把Q值宣称为准确率或通用泛化能力。独立学习实验保留训练、冻结测试和相同情境再测，多样经历不保证改善。

NPC层使用本机Qwen3-4B-Instruct-2507 Q4_K_M，经llama.cpp CPU服务真实推理。信任、警戒与审计压力可查看；模型收到角色自己的记忆和最新局面，输出对白与行动提议。关系规则与世界层再核验角色、门槛、实际权限、已执行状态和结局状态。配置未就绪、模型失败或主动离线时明确使用离线规则对白，不冒充真实模型。

1.5B初次测试虽能返回JSON，但出现复述问题、角色混淆和越条件提议，已保留失败记录。升级4B后，六组真实API语义与游戏UI闭环检查通过；v13b联调又在正常时钟、真实键盘事件下实际取得权限，经模型提议和规则执行复核，最终完成三权与离场。该流程为可见计划的自动操作验证，没有注入血量、权限或结果，不是人工试玩，也不能替代v16最终演出验收。

开发辅助实际使用Codex代理协作、image_gen、Blender、Three.js/Vite与ffmpeg。模型、玩法AI、VFX审查分别处理，主负责人整合；未将Qoder或GX10写成实际使用经历。

## 当前验证与提交资料

最新全量程序检查207/207及build通过；V16七基础家族整合演出限定审核范围READY，玩家VFX子项通过；Echo未完整覆盖，正在补证。学习实验结算窄屏已修验；五场景新音频、三连和duck已实现并完成针对性检查，主观接受未完成。旧v1.1结果不覆盖本轮。当前16:20冻结stable=true、129文件，take03校正版已复制为正式视频，最终独审限定范围READY；最终独审限定范围READY，严格媒体false/P2保留；最终HTML冷开passed，人工听感/用户接受未确认。

- 在线体验：https://libra-sys.github.io/betray-the-algorithm/ ，静态规则NPC模式，部署成功；公网浏览器验收进行中，非云端真实模型。
- 源码地址：https://github.com/libra-sys/betray-the-algorithm ，main已公开，当前运行代码提交36ecfb2；自编源码及文档已设MIT许可，资产分发范围另列。
- 演示视频：take03校正版185.216秒1080p30、原声无配音，内部文件及证据已存在；严格采集间隔QC未通过，最终独审限定范围READY，已复制成正式交付视频。
- 正式交付计划：outputs/背叛算法-完整主线-v1.2.0.html；outputs/背叛算法-源码与网页-v1.2.0.zip；outputs/背叛算法-实机演示-v1.2.0.mp4。HTML/ZIP/视频均已实际交付；文件摘要见外置交付核验记录，后续文档commit不重包旧ZIP。
- 完整待交付项：[最终交付清单](../../FINAL_DELIVERY_CHECKLIST.md)。
- 运行说明：[START_HERE.zh-CN.md](../../START_HERE.zh-CN.md)。
- 本地模型下载与启动：[LOCAL_QWEN4B_REPRODUCE.md](../../docs/LOCAL_QWEN4B_REPRODUCE.md)。
- AI真实证据与边界：[NPC_EVIDENCE.md](../evidence-v12/NPC_EVIDENCE.md)。
- 评分对应证据：[SCORE_EVIDENCE.md](SCORE_EVIDENCE.md)；过程记录：[CREATION_DIARY.md](CREATION_DIARY.md)。

独立HTML可直接体验离线动作主线和规则NPC；真实模型聊天需要HTTP游戏服务与另外启动的推理服务。当前桌面Chrome/Edge需WebGL2；模拟窄屏与文件冷开不代表真实手机性能验收。部署准备见[部署文档](../../docs/MODELSCOPE_DEPLOYMENT_DRAFT.md)，本机未运行Docker或验证魔搭云推理；GitHub Pages已部署而公网浏览器验收进行中。

## 代码与资产许可

| 内容 | 许可与边界 |
|---|---|
| 自编源码与文档 | 根目录[LICENSE](../../LICENSE)为MIT；准备好源码不等于已经公开仓库。 |
| Three.js、Vite、meshoptimizer | 保留各自MIT及第三方声明，不把依赖宣称为自编。 |
| Quaternius走跑与部分候选战斗动作 | CC0动作重定向，注明来源；不将全部战斗曲线宣称为原创。 |
| Qwen权重、llama.cpp | 分别遵循模型和推理引擎许可，不随源码ZIP提供；下载地址与摘要见本地复现文档。 |
| ZERO/ORACLE身体模型 | 用户确认由腾讯混元3D生成，后经项目修复、减面与绑定；已核官方网页输出权属条款，提供依法使用、包括商业使用的依据。保留AI生成标识与权利声明，实际账户/输入授权及开放资产再许可范围另列，未改授MIT；详见[来源核对](../../docs/HUNYUAN3D_ASSET_PROVENANCE.md)。 |
| 生成头像、立绘与概念图 | 保留生成与来源记录，未改授MIT；概念图不冒充实际游戏画面。 |
| 配乐、音效及其他资产 | 场景音乐与未映射音效为项目合成；九条实际使用音效为Kenney CC0，逐文件来源与完整许可见`src/assets/audio/README.md`及`public/licenses/kenney-audio-CC0-1.0.txt`。其余见[资产权利说明](../../docs/ASSET_RIGHTS.md)、[音频来源](../AUDIO_LICENSES.md)和资产目录声明。 |
| 商业游戏参考 | 仅分析动作与演出，不分发参考影片，不直接采用其动作或美术文件。 |

上述文案不构成对所有素材可全面开源或自由再分发的声明；正式发布前按各类资产范围处理。


魔搭静态创空间现已实际部署：空间 https://modelscope.cn/studios/libra4869/betray-the-algorithm ，运行页 https://libra4869-betray-the-algorithm.ms.show 。API与访客页确认Running/public/sdkstatic，公开variables为空，free资源、未选择付费；真实页面进入/动作/NPC浏览器验收正在进行，未据此冒称零错误。静态站仍只有本地算法和离线规则NPC，无云端4B，本机真实4B需单独启动。 平台实测拒绝非LFS文件超过10MiB；26MB play.html已通过Git LFS上传，space git提交84ebe55正常快进保留初始化历史，不能沿用旧100MB假设。Spotlight已发布：https://www.modelscope.cn/posts/439634 ，匿名核验通过；比赛表单由用户自行提交。


最终交付补记：HTML、完整源码ZIP、原声无配音MP4均已实际交付；源码ZIP1051条目安全核验通过，九条Kenney音效和许可证齐，全新解压目录真实npm ci+build后HTML SHA与最终fbe8…7fb2完全一致。Spotlight手记已真实发布：https://www.modelscope.cn/posts/439634 ，作者libra（profile/libra4869）、2026-12-01，匿名可访问及图片核验通过；初始推广浮层不是审核状态。比赛表单由用户本人填写提交，本项目不代提交、不冒回执、不保证评分。已交源码ZIP保留17:30快照，不因后续手记与核验补记而重包；以外置交付核验和最终说明记录后续完成状态。
