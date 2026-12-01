# 背叛算法 v1.2 运行与交付说明

《背叛算法·第零号裁决庭》是一款第三人称3D动作短篇。先用实际行动留下习惯，等待先知锁定预测，再改变行为取得反证。反证回写实际命中后才能撤权；收回三份权限、击破核心，再沿庭后亮线走过出口，才完成主线。

当前源码版本为1.2.0。截至2026-12-01 16:21（北京时间）：最新全量程序检查207/207通过（`design/V12_FINAL_PUBLIC_AUDIO_TESTS.txt`，exit0），最新build通过（`design/V12_FINAL_PUBLIC_AUDIO_BUILD.txt`）。Kenney Impact Sounds/Sci-Fi Sounds九条CC0音效已真实接入。最终单HTML冷开passed，无HTTP请求、无浏览器异常，九条OGG真实解码且实际攻击播放sample；1366/390/844三尺寸十控件均可命中，见`design/evidence-v12/FINAL_PUBLIC_AUDIO_COLD_OPEN.json`。五场景音乐、三连与duck已实现，主观听感接受仍未完成。V16七基础整合演出限定范围READY，Echo按独审具体覆盖范围记录，不将标题扩大为整体通过。当前冻结为`work/v11/v12-public-audio-1620`（stable=true，129文件）；take03正在录制，尚无正式新视频通过结论。take02游戏真实win，但工具整串录音导出超时，不能作为正式交付视频；4MiB分块原始/导出SHA一致诊断已通过，见`design/AUDIO_FINALIZE_DIAGNOSTIC.md`，该合成诊断不是通关或正式录音证据。GitHub仓库已创建但空仓无commit，尚未开源；Pages工作流/脚本已准备但未部署，魔搭亦未部署，尚未正式投稿。最终用户接受仍独立保留。旧v1.1验收不覆盖本轮。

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

- [AI最小证据](design/evidence-v12/NPC_EVIDENCE.md)：三角色真实回复、低信任拒绝、实际1权后复核、三权离场、首次发送与失败回退检查。自然整局证据对应v13b联调，不是v16最终冻结版或真人试玩。
- [评分与证据清单](design/contest-20261201/SCORE_EVIDENCE.md)、[创作手记](design/contest-20261201/CREATION_DIARY.md)、[提交文案草稿](design/contest-20261201/SUBMISSION_COPY.md)。
- [V16整合演出独立复审](design/V16_INTEGRATED_PRESENTATION_REVIEW.md)：七基础家族在本次冻结审核范围READY；Echo未全覆盖，不扩成整体或主观音效接受。[玩家VFX接触复审](design/V12_PLAYER_VFX_REVIEW.md)记录该子项。
- 最新全量程序检查207/207、最新build通过；学习实验结算窄屏已修验。新音乐、三连与duck已做，Kenney九条CC0音效已接入且冷开真实解码/播放，主观听感仍待接受。当前冻结stable=true、129文件，take03正在录制；最终媒体、Echo补证与冻结包复验按[最终交付清单](FINAL_DELIVERY_CHECKLIST.md)逐项填写，不把测试计数或报告标题当整体通过。
- [本地模型下载](docs/LOCAL_QWEN4B_REPRODUCE.md)、[部署准备](docs/MODELSCOPE_DEPLOYMENT_DRAFT.md)。容器运行、公开访问和真实手机性能不能由本地HTTP或模拟窄屏检查代替。

最终交付补记：冻结文件名与SHA256、最终检查报告、take03完整媒体检查、Echo补证、新音频主观接受、公开体验与源码链接均见[最终交付清单](FINAL_DELIVERY_CHECKLIST.md)；未填写项仍为待完成。

## 代码与素材权利

自编源码和文档按根目录 [MIT许可证](LICENSE) 提供；MIT不覆盖全部素材。[资产权利说明](docs/ASSET_RIGHTS.md)列出具体边界。

Kenney九条实际采样为CC0，逐文件来源见`src/assets/audio/README.md`，完整许可见`public/licenses/kenney-audio-CC0-1.0.txt`。Three.js、Vite、meshoptimizer等保留各自许可；Quaternius CC0走跑和部分战斗动作经过重定向，不将它们宣称为项目原创动作。Qwen模型和llama.cpp分别遵循模型与推理引擎许可，权重和运行程序不在源码ZIP内。ZERO/ORACLE身体模型由用户确认来自腾讯混元3D；已核网页协议第5.3条输出权属，为依法使用、包括商业使用提供依据，公开传播须保留AI标识和权利声明。实际账户/输入授权及独立资产再许可范围未全部确认；身体模型、生成头像与插画均未改授MIT，详见[来源核对](docs/HUNYUAN3D_ASSET_PROVENANCE.md)。商业游戏参考只作分析，不随包分发，不采用其动作或美术文件。
