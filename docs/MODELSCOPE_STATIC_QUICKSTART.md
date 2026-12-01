# 魔搭静态创空间：最快上线步骤

当前魔搭静态创空间已实际创建、上传并Running。空间：https://modelscope.cn/studios/libra4869/betray-the-algorithm ；运行页：https://libra4869-betray-the-algorithm.ms.show 。API与访客页确认Running/public/sdkstatic，公开variables空，free未选付费；独立UI验收正在进行，不提前写零错误。按本次安装的官方ModelScope Studio技能：预构建index.html可用sdk_type=static；static没有构建步骤，不选择硬件。本路线不依赖Docker、GPU或模型服务。

## 已备文件

- 部署目录：`J:/app-data/betray-modelscope-static-v120`，11文件。
- ZIP：`G:/ai创造者优秀/outputs/背叛算法-魔搭静态部署包-v1.2.0.zip`，14,486,486字节。
- ZIP SHA256：`cdc4e69ac484308dd003c5a949cf50e0b687424b01e6fc48a79ffdd6c6c78f7e`。
- 内部play.html：26,018,761字节，SHA256 `fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`，与最终游戏一致。
- `index.html`是站点入口，进入`play.html?npc=offline`；保留AI素材、第三方说明、完整许可目录、LICENSE、README和部署清单。不包含私有env、令牌、Node依赖或模型权重。

## 用户账户与授权

自动创建/上传/部署需要用户自己的有效`MODELSCOPE_API_KEY`。本次已使用用户临时授权完成部署；令牌不在公开包中，本说明不包含或读取令牌。后续更新仍需用户授权凭据，不要把令牌发到公开目录、提交表单文案、README、前端或平台公共variables。本静态游戏不需要向访客暴露任何推理密钥。

本人登录网页也可手动创建和上传；这仍需用户对相应账户有授权。后续操作不要把授权令牌放入公开variables或源码。

## 最短手动流程

1. 登录正确站点的本人ModelScope账户，创建创空间，选择**static/静态网站**，公开可见。不要选择Docker、Gradio或Streamlit，不设置npm build或硬件。
2. 解压ZIP，将**解压后的内容**上传到创空间仓库根目录，确保根目录直接有index.html和play.html，不要再套一层目录，也不要仅上传未解压ZIP。平台已实际拒绝非LFS文件超过10MiB；本包26MB play.html必须Git LFS上传（已成功），不能按旧100MB假设操作。后续使用已授权Git/API同步同一目录并保留LFS配置；不要把游戏源码根目录当静态包上传。
3. 按平台实际按钮保存/提交并部署。只有平台返回真实成功后才记为已部署；自动化同步时沿用官方技能的创建/同步/deploy/status流程，令牌只在本机私有进程内使用，不写公开文件或日志。
4. 打开真正创空间及其运行页：检查首页、进入按钮、DEMO菜单、模型加载、开始、规则NPC回复与实际游戏；静态模式API请求应为空。保留实际SpaceURL、部署状态和浏览器证据。
5. 提交表单“魔搭创空间链接”填写真正的空间URL，不能用GitHub仓库或GitHub Pages链接替代。Spotlight创作手记按表单要求另行发布并回填真实URL；本部署包不等于手记已发布或正式投稿已完成。

## 模式与许可边界

静态包提供本地行为预测、表格Q-learning与离线规则NPC；不提供云端真实4B、不连接访客本机推理。真实模型完整流程已有本机证据，复现见[本地模型说明](LOCAL_QWEN4B_REPRODUCE.md)与公开源码START_HERE。Docker真实模型部署是另一条路线，容器/云推理尚未验证；不能把静态上传成功称为真模型云端上线。

自编源码和文档MIT不覆盖全部美术。部署包保留AI标识、混元输出来源与权利声明、Quaternius与Kenney CC0全文，以及Three.js等说明；具体资产范围见[资产权利](ASSET_RIGHTS.md)。

## 最后回填

- 魔搭账户/空间身份：libra4869/betray-the-algorithm，已授权部署。
- 真实创空间URL：https://modelscope.cn/studios/libra4869/betray-the-algorithm 。
- 真实运行页URL：https://libra4869-betray-the-algorithm.ms.show 。
- 部署证据：API/guest Running/public/sdkstatic、公开variables空；space git84ebe55正常快进保留初始化历史，play.html LFS已上传。实际UI报告待独立代理。
- Spotlight手记URL：用户已授权协助发布，官方网页登录待用户；尚未发布，不填假URL。
- 正式表单提交与回执：待执行。
