# 本地4B模型复现（Windows / CPU）

2026-12-01实际已运行：Qwen3-4B-Instruct-2507 Q4_K_M，通过llama.cpp b12774 CPU服务，在本机8791端口完成6组真实API语义测试及游戏UI规则链检查。证据见work/npc-v12-fast/real-model-responses.json、real-model-ui-results.json。随后已用实际键盘取得权限、复核并完整通关，见下方新增证据；不替代最终包复验。

模型权重和llama.cpp不随源码ZIP提供。下面M盘只是本机示例，可改到有足够空间的任意目录。模型文件约2.50GB，另预留下载、上下文和运行内存空间；没有验证GPU或GX10性能。

## 下载准备

llama.cpp CPU发行包来源：https://github.com/ggml-org/llama.cpp/releases/tag/b12774 。选择llama-b12774-bin-win-cpu-x64.zip，保留MIT许可文件。可在PowerShell执行：

```powershell
$npcHome = 'M:\betray-local-npc'
New-Item -ItemType Directory -Force -Path $npcHome | Out-Null
Invoke-WebRequest 'https://github.com/ggml-org/llama.cpp/releases/download/b12774/llama-b12774-bin-win-cpu-x64.zip' -OutFile "$npcHome\llama-b12774-bin-win-cpu-x64.zip"
Expand-Archive -LiteralPath "$npcHome\llama-b12774-bin-win-cpu-x64.zip" -DestinationPath "$npcHome\llama-b12774"
```

实际权重文件：Qwen3-4B-Instruct-2507-Q4_K_M.gguf，2,497,281,120字节。量化发布仓库：unsloth/Qwen3-4B-Instruct-2507-GGUF；已核下载来源为ModelScope镜像，并与Hugging Face同文件LFS hash核对。原模型入口：https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507 （Apache-2.0）；量化仓库附带许可文件须随最终分发再次保留核对。

```powershell
Invoke-WebRequest 'https://modelscope.cn/models/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/master/Qwen3-4B-Instruct-2507-Q4_K_M.gguf' -OutFile "$npcHome\Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
Get-FileHash -Algorithm SHA256 -LiteralPath "$npcHome\Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
```

权重SHA256应为`3605803B982CB64AEAD44F6C1B2AE36E3ACDB41D8E46C8A94C6533BC4C67E597`。llama.cpp CPU ZIP SHA256为`44B70B20F3374EEC3D16A002BECEEFEF33CC3565678CAEB3EEA5F6CACBA61836`；版本b12774、commit171527522、MIT。哈希不符时停止使用并核对下载，而不是改写期望值。

## 启动模型

以下参数来自本机实际运行进程，CPU模式、4线程、4096上下文、单并发。不会停止现有模型进程；端口占用时先确认是否已有该服务。

```powershell
$npcHome = 'M:\betray-local-npc'
& "$npcHome\llama-b12774\llama-server.exe" -m "$npcHome\Qwen3-4B-Instruct-2507-Q4_K_M.gguf" --host 127.0.0.1 --port 8791 -c 4096 -t 4 -ngl 0 --parallel 1 --alias qwen3-npc --cors-origins localhost
```

模型在这个终端前台运行；关闭用Ctrl+C。另开终端读取`http://127.0.0.1:8791/health`和`/v1/models`，模型别名应为qwen3-npc。健康成功仅表示服务响应，仍需真实对话验证。

## 启动游戏服务

将以下内容保存为项目根目录私有文件.env.development.local；不要公开或放入源码ZIP：

```dotenv
NPC_PROVIDER=openai
NPC_BASE_URL=http://127.0.0.1:8791/v1
NPC_MODEL=qwen3-npc
NPC_API_KEY=local-only
NPC_TIMEOUT_MS=45000
```

local-only只是本机无鉴权推理端点的非秘密占位值，不能用于真正需要凭据的云服务。该端点仅本机可访问，不适用于直接填入云容器。

在游戏项目目录另开PowerShell：

```powershell
npm.cmd ci
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Build
```

脚本已核对：要求Node22.12+、构建dist/index.html、读取上述私有配置，默认监听127.0.0.1:8787。浏览器打开http://127.0.0.1:8787 ，在实际NPC界面确认“真实模型对话 / qwen3-npc”，分别检查记忆、关系、规则拒绝与获准行动。源码ZIP无权重时，单独执行npm不会自动下载或启动模型。

1.5B失败响应保留为历史记录，不作为当前4B通过的反证或质量替代。当前通过的是特定测试情境，长期对话、任意输入、用户接受和真实模型云端部署仍需分别验证。Pages静态试玩已发布，但不提供云端真实模型。



## 正常输入完整链路更新

自然完整功能链路已通过：work/natural-npc-v14/report.json记录正常时钟、真实CDP键盘与三角色qwen3-npc对话，无fixture、手动advance、HP/权限/结果写入。档案线索与ZERO承诺生效；实际取得1权（tick652）后，模型提议accept_review，经规则校验写入world=true；最终3权、Boss0、HP88、27次Q更新，tick5523约92.0游戏秒实际走到出口z=-12.04786，进入公开复核结局，无浏览器异常。墙时116.409秒，含聊天及一次环境stall暂停，tick1792实际点击继续；这是可见计划自动操作，不能称为真人试玩、无人值守连续无顿。该证据对应v13b表现的功能链路，不替代v14商业动作复审或最终冻结包。



## 16:43最终流程与下载边界

源码main现已公开：https://github.com/libra-sys/betray-the-algorithm 。Pages https://libra-sys.github.io/betray-the-algorithm/ 仅静态离线NPC，不能替代本页两个本地服务。最终take03通过7次真实model回复、档案/承诺/1权后复核、三权与真实离场，HP48、31次Q更新；实际记录见`design/evidence-v12/FINAL_REAL_MODEL_PLAYTHROUGH.json`。该自动操作证据与旧v13b结果分别保留，不代表任意输入、人工听感或用户接受。

下载权重与llama.cpp仍按上方来源、SHA256和各自许可核对；权重/推理程序不随源码ZIP或静态站分发。计划HTML/源码ZIP/MP4尚未正式复制打包，不能把计划文件名当现成下载链接。魔搭空间URL待用户提供。
