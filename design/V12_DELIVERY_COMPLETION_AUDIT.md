# V1.2 目标完成与交付审计

2026-12-01交付收口。桌面Demo及限定范围最终独审READY，当前实测无新P1；已交软件与文档更新分离。运行代码提交36ecfb2，已交源码ZIP是17:30快照，后续手记发布和核验由外置记录补充，不改包。正式比赛表单由用户本人提交，不代提交、不冒回执、不保证满分。

| 目标 | 当前完成结果 | 具体证据与范围 |
|---|---|---|
| 第三人称3D与正式双角色 | 已接入ZERO/ORACLE正式GLB、场地与镜头 | `src/arena3d-view.ts`、`src/assets/models/README.md`；`V12_FINAL_INDEPENDENT_REVIEW.md`、`evidence-v12/FINAL_COMBAT.png`。截图与实际模型不混作概念图。 |
| 普攻、重击、反击与Boss动作 | 实际连续战斗演出及真实输入派生已验证 | `V16_INTEGRATED_PRESENTATION_REVIEW.md`、`V16_ECHO_SUPPLEMENT_REVIEW.md`、`V12_REAL_DEFENSE_BRANCHES.md`与最终独审。按各报告真实观察范围，不把未自然完整执行Echo写成已验全。 |
| 骨骼与动画加工 | 已修复/绑定/重定向并接入运行资源 | `src/assets/models/README.md`、`public/licenses/quaternius-universal-animation-standard-CC0-1.0.txt`、最终演出独审；肩领局部接缝P2及无指骨/面部/真实衣发物理保留，不把片段数当质量验收。 |
| VFX与接触反馈 | 已接入刀轨主形与分层反馈、按实际接触触发 | `V12_PLAYER_VFX_REVIEW.md`、`V12_FINAL_INDEPENDENT_REVIEW.md`；未以概念画或程序测试代替实际画面。 |
| 本地学习与完整主线 | 真实三权、Boss0、实际穿出口后summary win | `evidence-v12/FINAL_REAL_MODEL_PLAYTHROUGH.json`：出口z=-12.0401、HP48、31次真实Q更新，U/O/P/I实际使用；明示自动CDP输入、正常时钟，不是人工通关或状态注入。 |
| NPC记忆、量化状态与真实模型 | 三角色独立记忆/历史、信任/警戒/审计压力参与，7次真实本机4B回复 | `src/npc-memory.ts`、`src/npc-dialogue.ts`、`server/npc-dialogue.mjs`；最终整局JSON、`evidence-v12/NPC_EVIDENCE.md`。档案/承诺/一权后复核均有实际世界变化；模型只提议，独立规则核验，不聊天授三权。 |
| 菜单、设置、结算与窄屏 | DEMO菜单/模型加载/实际结算及相关控件检查完成 | `evidence-v12/FINAL_STATIC_NPC_COLD_OPEN.json`、`FINAL_STATIC_NPC_MENU.png`、`FINAL_SUMMARY.png`；`V12_LEARNING_FLOW_REVIEW.md`，三尺寸十控件命中；模拟窄屏不是手机硬件测试。 |
| 音乐与音效 | 五场景音乐、三连差异、duck与九条Kenney CC0实际采样完成 | `src/game-audio.ts`、`src/assets/audio/README.md`、`AUDIO_LICENSES.md`、最终冷开九decode/实际sample播放；数字检查不是耳机/扬声器主观听感接受。 |
| 许可与AI来源 | 源码/文档MIT与美术/第三方分开声明 | 根LICENSE、`docs/ASSET_RIGHTS.md`、`docs/HUNYUAN3D_ASSET_PROVENANCE.md`、`public/AI_ASSET_CREDITS.md`及完整CC0；混元输出第5.3条与AI标识保留，美术未改授MIT。 |
| 程序与Linux CI | 207/207全量与真实Linux全新安装/测试/构建通过，Pages发布成功 | `V12_FINAL_PUBLIC_AUDIO_TESTS.txt`、`V12_FINAL_PUBLIC_AUDIO_BUILD.txt`、`V12_LINUX_PAGES_CI.txt`；成功run46608909708及最新46611145247，失败初次CI历史不冒充成功。 |
| 完整源码包与干净重建 | HTML/ZIP已正式生成，1051条目；全新目录真实npm ci+build，重建HTML SHA完全一致 | 外置`outputs/背叛算法-交付核验-v1.2.0.json`；私有env/缓存/work/权重/影片/私钥0、公开env示例恰1，.github/九OGG/许可证齐，无link既有依赖。 |
| GitHub源码与静态试玩 | main公开、Pages浏览器实测通过 | `V12_PUBLIC_PAGES_VERIFICATION.md`及五图；query/file离线不探测API、普通HTTP默认auto不变；本机auto真实4B另有24.97秒回复证据，静态站不提供云推理。 |
| 魔搭创空间 | Running/public/static，canonical iframe实际进入/动作/NPC通过 | `V12_MODELSCOPE_PUBLIC_VERIFICATION.md`及三图；W/J Boss4200→4178，NPC规则/API=[]、游戏自身无错误。平台外层401/PermissionsPolicy两类错误及九warnings保留。26MB play用LFS上传，实测非LFS阈值10MiB。 |
| Spotlight手记 | 已发布且匿名可访问，作者libra、日期2026-12-01 | https://www.modelscope.cn/posts/439634 ；外置`outputs/背叛算法-手记发布核验-v1.2.0.json`及五图。初始推广浮层非审核，未虚构文章URL。 |
| 正式演示与交付 | HTML/源码ZIP/原声无配音MP4均已交付 | `V12_FINAL_INDEPENDENT_REVIEW.md`、`evidence-v12/FINAL_MEDIA_QC.json`、`FINAL_TIMELINE_REPAIR.json`；185.216秒1080p30，6206原帧按原timestamps全保留排序、原音轨不换；外置最终说明列实际文件/摘要。 |

## 明确保留的证据边界

- 最终独审READY限报告实测桌面Demo与校正版演示片，用户接受另行保留，未保证比赛评分。
- 严格媒体`adequateActualCaptureRate=false`、`technicalPassed=false`：p95间隔0.1000199秒超过0.1秒阈值；一次开场约0.5166秒捕获停顿和可见暂停恢复、P2未隐藏。不是全程无顿或严格QC全绿。
- 人工主观听感、真实手机硬件、GX10与Docker运行未验证；两站静态不提供云端4B。本机真实4B功能流程有实际记录，不混为云端部署。
- 早期take02真实win但整串录音导出超时，不作为正式视频；4MiB分块SHA一致仅为传输诊断。
- 正式比赛表由用户填写/提交；无代提交或虚构回执。源码包不因本次后续审计重打，后续文档commit由主负责人发布。
