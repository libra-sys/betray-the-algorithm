# 背叛算法 v1.2 运行与交付说明

2026-12-01交付补记：正式HTML、完整源码ZIP和无配音实机MP4已生成，源码包在全新解压目录真实安装依赖并重建，HTML与发行文件SHA256完全一致。魔搭创空间与公开手记分别为 https://modelscope.cn/studios/libra4869/betray-the-algorithm 和 https://www.modelscope.cn/posts/439634 。ZIP内文档保留打包时的状态快照；后续发布与实际文件核验见交付目录的核验JSON，不改写已交付ZIP。

《背叛算法·第零号裁决庭》是一款第三人称3D动作短篇。先用实际行动留下习惯，等待先知锁定预测，再改变行为取得反证。反证回写实际命中后才能撤权；收回三份权限、击破核心，再沿庭后亮线走过出口，才完成主线。

当前源码版本为1.2.0。截至2026-12-01 16:55（北京时间）：桌面Demo实现与限定范围最终独审已完成，结论READY、实测范围无新P1；人工听感与用户最终接受未确认，不把它们冒充已完成。运行代码提交`36ecfb2`已公开，Pages run `46611145247`成功。源码：https://github.com/libra-sys/betray-the-algorithm ；静态试玩：https://libra-sys.github.io/betray-the-algorithm/ 。入口使用`play.html?npc=offline`：query/file初始离线且不探测API，本机普通HTTP默认auto保持不变。公网浏览器最终验收已通过（限定本次实测）；魔搭静态空间已Running且canonical iframe实测通过，静态页不提供云端4B。

最终HTML为26,018,761字节，SHA256 `fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`；最终冷开见`design/evidence-v12/FINAL_STATIC_NPC_COLD_OPEN.json`及MENU图，DEMO标识、九OGG解码/实际攻击sample与三尺寸十控件等passed。相对take03录像只改菜单DEV→DEMO和静态入口选择/探测；核心规则、模型与声音未改，继承对应有效证据，不把旧HTML哈希当新包身份。

校正视频已正式复制为`outputs/背叛算法-实机演示-v1.2.0.mp4`，147,510,427字节、SHA256 `e251562a0df0a662ea339ca1b196d995ce683d63b8f98fcdb42332e8a0999828`；185.216秒1080p30、原声无配音。七次真实model、档案/承诺/一权后复核、三权/Boss0/出口z=-12.0401/summary win、HP48、31Q更新，U/O/P/I均实际使用。全部6206原帧按原timestamps稳定重排，原音轨保留；一次开场可见停顿与暂停恢复、严格采集间隔false及P2保留：p95=0.1000199秒超过0.1秒，未改阈值，technicalPassed仍false，不称媒体QC全绿。正式HTML/源码ZIP已交付，最终字节/摘要与干净重建见外置交付核验记录；尚未正式投稿。旧v1.1验收不覆盖本轮。

## 只体验游戏

使用桌面 Chrome 或 Edge 打开交付包内的 `背叛算法.html`；源码构建后的同名文件在 `dist/背叛算法.html`。需要浏览器支持 WebGL2，等待角色加载完成后开始。首次点击后可播放原声，设置中可静音、调整音量和开启柔和特效。

独立HTML内嵌游戏资源，不需要安装Node或下载语言模型。它使用明确标记的“离线规则对话”；本地行为预测与表格Q-learning战斗仍正常运行。双击HTML不会启动本地4B模型，也不能连接文件旁边并不存在的服务端API。

## 从源码启动离线模式

安装 Node.js 22.12 或更新版本，在解压后的项目根目录打开 PowerShell，执行：

```powershell
npm.cmd ci
'NPC_PROVIDER=offline' | Set-Content -LiteralPath .env.offline.local -Encoding utf8
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Build -EnvFile .env.offline.local
```

浏览器打开 [http://127.0.0.1:8787](http://127.0.0.1:8787)。该命令构建并启动正式Node服务，关闭服务用 Ctrl+C。已有构建时可省去 `-Build`；端口冲突时加 `-Port 8788`，浏览器也改用8788。不需要管理员权限或全局安装依赖。

开发修改可另用 `npm.cmd run dev -- --port 8897 --strictPort`，这是开发入口，不替代最终生产构建验证。

## 启动本地4B真实模型

先按 [本地4B下载与复现](docs/LOCAL_QWEN4B_REPRODUCE.md) 下载 llama.cpp b12774 CPU版本和 `Qwen3-4B-Instruct-2507-Q4_K_M.gguf`，核对文档中的SHA256。权重约2.50GB，不随源码包提供，也不会由npm自动下载。下面以 `M:\betray-local-npc` 为例，可自行换成实际目录。

在第一个PowerShell窗口启动模型，并保持窗口运行：

```powershell
$npcHome = 'M:\betray-local-npc'
& "$npcHome\llama-b12774\llama-server.exe" -m "$npcHome\Qwen3-4B-Instruct-2507-Q4_K_M.gguf" --host 127.0.0.1 --port 8791 -c 4096 -t 4 -ngl 0 --parallel 1 --alias qwen3-npc --cors-origins localhost
```

在第二个PowerShell窗口进入游戏项目根目录，保存仅本机使用的配置并启动游戏：

```powershell
@(
  'NPC_PROVIDER=openai'
  'NPC_BASE_URL=http://127.0.0.1:8791/v1'
  'NPC_MODEL=qwen3-npc'
  'NPC_API_KEY=local-only'
  'NPC_TIMEOUT_MS=45000'
) | Set-Content -LiteralPath .env.development.local -Encoding utf8
npm.cmd ci
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Build
```

`openai` 在这里表示兼容接口协议，实际调用的是本机Qwen模型；`local-only` 是无鉴权本机端点的非秘密占位值。不要将真实云服务密钥写入客户端、`VITE_`变量或源码包。

打开 [游戏入口](http://127.0.0.1:8787)，选择“角色交流”，保持“自动连接模型”。配置成功只会先显示“已配置，待实际回复确认”；发送后出现真实角色回答和“真实模型对话 / qwen3-npc”，才是这次调用成功。模型失败或超时会明确回退为离线规则对话；也可以手动选择离线模式。模型和游戏是两个独立前台服务，各自用Ctrl+C关闭。

## 操作与三角色作用

| 输入 | 作用 |
|---|---|
| WASD / 方向键；右键拖动 / 滚轮 | 移动；旋转 / 缩放镜头 |
| J；H | 三连普攻；重击或按住后释放蓄力，支持J-H和J-J-H派生 |
| K / 空格；F；按住G；L | 闪避；振刀；防守；佯攻 |
| U；O；P；I | 录痕；断链；反证回写；终式 |
| Esc | 暂停；关闭当前通讯时不穿透改变原暂停状态 |

U场内至少重复三次真实行动，等预测与预警锁定后再改变行为，让整套反制落空。取得反证后，用P或I实际命中回写；后两层锁芯还需要先将核心护盾降至相应门槛，再取得新凭证。不会因聊天、站在圈内或攒旧层凭证自动通关。另有独立150秒学习实验，展示训练与冻结测试，多样经历不保证后测改善。

| 角色 | 实际作用 |
|---|---|
| ZERO 零 | 记录自主选择承诺；真正离场后可形成自主承诺结局分支。 |
| ARCHIVIST 档案员 | 信任≥48、警戒≤65时可提议交付档案证言，规则执行后证据终端高亮。 |
| ORACLE 先知 | 信任≥52、已有档案证言且实际撤回至少1权时可提议复核；真正离场后形成公开复核分支。 |

三人分别保存历史、记忆、信任与警戒；审计压力随当前战局变化，提供语气上下文，不授予权限。模型提议必须经过独立规则和世界层检查。打开通讯暂停战斗；重开清空本局世界标记，刷新保留角色记忆，旧记忆不会自动重放行动。“清空记忆”需再次确认，只清角色记忆，不撤销已经发生的场景行动。结算后只能交流、查看记忆，不能追改结局。

## 验证和交付索引

- [最终真实模型整局](design/evidence-v12/FINAL_REAL_MODEL_PLAYTHROUGH.json) · [严格媒体QC](design/evidence-v12/FINAL_MEDIA_QC.json) · [原时间戳排序说明](design/evidence-v12/FINAL_TIMELINE_REPAIR.json)：take03当前结果，保留采集间隔项false、开场停顿和主观接受边界。
- [AI最小证据](design/evidence-v12/NPC_EVIDENCE.md)：三角色真实回复、低信任拒绝、实际1权后复核、三权离场、首次发送与失败回退检查。自然整局证据对应v13b联调，不是v16最终冻结版或真人试玩。
- [评分与证据清单](design/contest-20261201/SCORE_EVIDENCE.md)、[创作手记](design/contest-20261201/CREATION_DIARY.md)、[提交文案草稿](design/contest-20261201/SUBMISSION_COPY.md)。
- [V16整合演出独立复审](design/V16_INTEGRATED_PRESENTATION_REVIEW.md)：七基础家族在本次冻结审核范围READY；Echo未全覆盖，不扩成整体或主观音效接受。[玩家VFX接触复审](design/V12_PLAYER_VFX_REVIEW.md)记录该子项。
- 最新全量程序检查207/207、最新build通过；学习实验结算窄屏已修验。新音乐、三连与duck已做，Kenney九条CC0音效已接入且冷开真实解码/播放，主观听感仍待接受。当前冻结stable=true、129文件，take03校正版已复制为正式视频，最终独审限定范围READY；最终媒体、Echo补证与冻结包复验按[最终交付清单](FINAL_DELIVERY_CHECKLIST.md)逐项填写，不把测试计数或报告标题当整体通过。
- [本地模型下载](docs/LOCAL_QWEN4B_REPRODUCE.md)、[部署准备](docs/MODELSCOPE_DEPLOYMENT_DRAFT.md)。容器运行、公开访问和真实手机性能不能由本地HTTP或模拟窄屏检查代替。

最终交付补记：冻结文件名与SHA256、最终检查报告、take03完整媒体检查、Echo补证、新音频主观接受、公开体验与源码链接均见[最终交付清单](FINAL_DELIVERY_CHECKLIST.md)；未填写项仍为待完成。

## 代码与素材权利

自编源码和文档按根目录 [MIT许可证](LICENSE) 提供；MIT不覆盖全部素材。[资产权利说明](docs/ASSET_RIGHTS.md)列出具体边界。

Kenney九条实际采样为CC0，逐文件来源见`src/assets/audio/README.md`，完整许可见`public/licenses/kenney-audio-CC0-1.0.txt`。Three.js、Vite、meshoptimizer等保留各自许可；Quaternius CC0走跑和部分战斗动作经过重定向，不将它们宣称为项目原创动作。Qwen模型和llama.cpp分别遵循模型与推理引擎许可，权重和运行程序不在源码ZIP内。ZERO/ORACLE身体模型由用户确认来自腾讯混元3D；已核网页协议第5.3条输出权属，为依法使用、包括商业使用提供依据，公开传播须保留AI标识和权利声明。实际账户/输入授权及独立资产再许可范围未全部确认；身体模型、生成头像与插画均未改授MIT，详见[来源核对](docs/HUNYUAN3D_ASSET_PROVENANCE.md)。商业游戏参考只作分析，不随包分发，不采用其动作或美术文件。


最终36ecfb2/run46611145247公网浏览器验收已完成：入口launch带`?npc=offline`，data SVG favicon、菜单DEMO、模型ready且开始可用；NPC规则回复成功，API请求为空，无favicon请求/console errors；关闭通讯后实际开始进入play，devhook=false。本机`8897/?npc=offline`亦无API请求；手动切auto后status/chat均200，实际OpenAI compatible / qwen3-npc模型回复24.97秒，console0、warnings0。静态站仍不提供云端模型，真实4B证据来自本机服务。 证据见[最终公网与本机模式验收](design/V12_PUBLIC_PAGES_VERIFICATION.md)及对应五图；不扩展为云端4B上线或人工主观接受。


魔搭静态创空间现已实际部署：空间 https://modelscope.cn/studios/libra4869/betray-the-algorithm ，运行页 https://libra4869-betray-the-algorithm.ms.show 。API与访客页确认Running/public/sdkstatic，公开variables为空，free资源、未选择付费；真实canonical iframe进入/攻击/NPC验收已通过；游戏自身无错误，平台外层401及PermissionsPolicy告警另列。静态站仍只有本地算法和离线规则NPC，无云端4B，本机真实4B需单独启动。 平台实测拒绝非LFS文件超过10MiB；26MB play.html已通过Git LFS上传，space git提交84ebe55正常快进保留初始化历史，不能沿用旧100MB假设。Spotlight已发布：https://www.modelscope.cn/posts/439634 ，匿名核验通过；比赛表单由用户自行提交。


魔搭canonical创空间iframe实际验收已完成（17:19–17:24）：页面Running，点击进入host/play.html?npc=offline，正式模型ready/开始可用；真实W/J使Boss4200→4178，NPC规则回复、API=[]，游戏自身无资源/API错误且无DEV hook。平台外层另有登录info401和unload PermissionsPolicy两类console错误及九warnings，独立保留，不称整个Studio零console。此项仅静态进入/攻击/规则NPC，不是云端4B或魔搭完整通关。 见[魔搭canonical公开运行验收](design/V12_MODELSCOPE_PUBLIC_VERIFICATION.md)及三图。


最终交付补记：HTML、完整源码ZIP、原声无配音MP4均已实际交付；源码ZIP1051条目安全核验通过，九条Kenney音效和许可证齐，全新解压目录真实npm ci+build后HTML SHA与最终fbe8…7fb2完全一致。Spotlight手记已真实发布：https://www.modelscope.cn/posts/439634 ，作者libra（profile/libra4869）、2026-12-01，匿名可访问及图片核验通过；初始推广浮层不是审核状态。比赛表单由用户本人填写提交，本项目不代提交、不冒回执、不保证评分。已交源码ZIP保留17:30快照，不因后续手记与核验补记而重包；以外置交付核验和最终说明记录后续完成状态。
