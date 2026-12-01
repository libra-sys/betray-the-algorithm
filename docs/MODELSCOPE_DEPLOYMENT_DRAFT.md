# ModelScope 部署：静态最快路线与真实模型另路（静态已Running，真实模型另路）

**当前最快路线：** 按已核官方ModelScope Studio技能，直接使用预构建静态包创建`sdk_type=static`公开创空间：无需build、无需硬件、无需Docker。部署包已生成，11文件；[静态部署步骤与ZIP摘要](MODELSCOPE_STATIC_QUICKSTART.md)。现已用用户临时授权实际部署成功：Studio https://modelscope.cn/studios/libra4869/betray-the-algorithm ，host https://libra4869-betray-the-algorithm.ms.show ，API/guest Running/public/sdkstatic、公开variables空、free无付费。真实UI验收待报告，不能以Running冒称零错误。平台已实拒非LFS>10MiB，26MB play.html现用LFS上传，space git84ebe55正常快进；不能沿用旧100MB阈值。静态包只提供规则NPC，不代表云端4B。

以下保留完整本地HTTP与Docker真实模型接入路线；容器和云推理未验证，不是当前static包的前置条件。

2026-12-01 16:55：桌面Demo已完成并有限定范围独审READY，源码与GitHub Pages静态试玩已公开；运行代码提交36ecfb2、Pages run46611145247成功。入口play.html?npc=offline及file初始离线不探测API；本机普通HTTP默认auto保持不变。静态站不提供云端真实模型，当前最终公网浏览器结论另记。正式 Node 服务已具备显式公网配置。静态空间已实际Running，下面Docker/云推理路线没有平台运行证据，不能代表真实模型已部署，不代表 GX10 验证。Docker 命令在当前机器不可用，镜像构建与容器运行均为 NOT_RUN。

## 正式入口与本地启动

需要 Node.js 22.12 或更新版本（Docker 使用 Node 22）。在本项目目录执行：

```powershell
npm.cmd ci
npm.cmd run build
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

启动脚本默认读取仅在本机保留的 `.env.development.local`，监听 `127.0.0.1:8787`。亦可加 `-Build` 构建，`-Port 8788` 改端口，`-EnvFile .env` 指定私有配置。不会安装全局软件或启动、停止模型服务。关闭当前前台服务使用 Ctrl+C。`npm run server` 则按 package.json 读取 `.env`。

浏览器入口 `/` 对应 `dist/index.html`；`/背叛算法.html` 是可直接下载并用 file:// 打开的独立文件。独立文件离线时使用规则 NPC，核心战斗的本地频率预测和表格 Q-learning 仍运行；本地文件不提供服务端模型 API。

## 容器构建与空间配置

```sh
docker build -t betray-algorithm .
docker run --rm -p 7860:7860 \
  -e APP_PUBLIC_ORIGIN=https://YOUR-SPACE-DOMAIN \
  betray-algorithm
```

`YOUR-SPACE-DOMAIN` 必须替换为平台实际分配的 HTTPS 游戏域名，不能填网站管理页、带路径的 URL 或通配符。ModelScope 实际端口规则仍需官网/空间信息确认；当前镜像预设 `HOST=0.0.0.0`、`PORT=7860`。非容器服务默认仍为 `HOST=127.0.0.1`、`PORT=8787`。

- `APP_PUBLIC_ORIGIN`：唯一可信的公网 HTTPS Origin，会自动将对应 Host 加入白名单，浏览器写 API 必须匹配此源。
- `APP_ALLOWED_HOSTS`：额外精确 Host，逗号分隔，可含端口。仅扩充读请求 Host，不额外授权跨源浏览器写入；禁止 `*`。平台内部探针 Host 可在核实后填写。
- 反向代理必须传递公开 Host。服务不从 `X-Forwarded-Host` 自动推导信任；不要为通过探针删除 Host/Origin 校验。
- 本机 Host 仍允许健康检查；本机浏览器写请求只允许当前端口的精确同源。外站 Origin 会被 403 拒绝，无 CORS 开放。

镜像多阶段构建安装完整开发依赖并构建，最终仅复制 `dist` 和 `server`，运行时无 npm 依赖且使用非 root 用户。`dist` 保留 `THIRD_PARTY_NOTICES.txt`、模型资产来源记录与 Three.js 许可证。`.dockerignore` 使用允许列表，不发送 `.env*`、node_modules、work、原始素材、GGUF/其他权重或本机 1.1GB 模型。公开前仍需核对最终资产授权、用户空间可见性与投稿要求。

## 模型配置（全部仅在服务端）

默认 `NPC_PROVIDER=offline`，明确显示规则 NPC。真实模型支持：

```text
NPC_PROVIDER=openai
NPC_BASE_URL=https://YOUR-INFERENCE-ENDPOINT/v1
NPC_MODEL=ACTUAL-MODEL-ALIAS
NPC_API_KEY=<平台 Secrets 中的真实值>
NPC_TIMEOUT_MS=25000
```

或 Ollama：`NPC_PROVIDER=ollama`，`NPC_BASE_URL=http://REACHABLE-OLLAMA:11434`，`NPC_MODEL=实际已安装模型名`。Ollama 不要求 API key。OpenAI compatible 当前要求非空服务端 key；本机无鉴权端点可使用无秘密的占位值，但不能将此值当作已配置真实凭据的证据。

本机已有 llama.cpp 路径为 `M:/betray-local-npc`；已知服务地址 `http://127.0.0.1:8791/v1`，别名 `qwen3-npc`，模型 Qwen3-4B-Instruct-2507 Q4_K_M。完整下载来源、SHA256和已核实启动参数见[LOCAL_QWEN4B_REPRODUCE.md](LOCAL_QWEN4B_REPRODUCE.md)；本脚本不会猜测可执行文件和权重路径或操作已有服务。该地址仅对本机有效，不应直接填到公网容器中；云端需可达且有授权的推理服务。当前4B已完成6组真实API语义及UI规则闭环检查，证据见work/npc-v12-fast；自然完整1权+复核+通关已通过（v13b功能链路；最终包复验pending）。

`LLM_API_KEY/LLM_BASE_URL/LLM_MODEL` 对应另一个可选策略接口，不等于 NPC 配置。密钥不应使用 VITE_ 前缀，也不能写进 Dockerfile、客户端或公开日志。

## 健康与验收边界

`GET /api/health`：`webserver=ready` 表示 HTTP 服务工作；`assetsReady` 为正式 index.html 存在性，缺失时响应 503。不会因离线 NPC 而阻止网页就绪。

`npc.configured` 只代表配置满足，不能证明模型可达。`npc.availability.state=not_checked` 表示尚无请求证据；实际成功模型回答后变为 `observed_available`，失败或模型输出被拒绝后为 `last_request_failed`，附上 checkedAt。它是最近一次请求观察，不是持续在线承诺，健康探针不主动消耗模型调用。strategy 的 availability 始终 not_checked，不能据此宣称模型可用。

当前验证：Linux全新CI已有207项程序检查、构建与Pages部署成功；本机曾以临时随机端口启动同一 Node 生产服务，真实 HTTP 验证根页面、中文独立 HTML 的 text/html、HTTPS 同源、跨源 403、非法 Host 403、精确代理 Host、错误配置失败。现有服务/NPC测试及部署测试通过，TypeScript 检查通过。Docker、ModelScope 外网入口、平台 Secrets 注入、云推理可达性、WebGL 实机与最终真人验收仍待真实环境完成。

如另行部署真实模型HTTP/Docker服务，还需确认实际 HTTPS Origin、平台探针 Host/PORT、CPU/GPU/内存与推理端点，然后部署并检查公开页面、三个角色的真实模型请求与失败回退。不得把静态页面上线等同于模型已上线。



## 正常输入完整链路更新

自然完整功能链路已通过：work/natural-npc-v14/report.json记录正常时钟、真实CDP键盘与三角色qwen3-npc对话，无fixture、手动advance、HP/权限/结果写入。档案线索与ZERO承诺生效；实际取得1权（tick652）后，模型提议accept_review，经规则校验写入world=true；最终3权、Boss0、HP88、27次Q更新，tick5523约92.0游戏秒实际走到出口z=-12.04786，进入公开复核结局，无浏览器异常。墙时116.409秒，含聊天及一次环境stall暂停，tick1792实际点击继续；这是可见计划自动操作，不能称为真人试玩、无人值守连续无顿。该证据对应v13b表现的功能链路，不替代v14商业动作复审或最终冻结包。

