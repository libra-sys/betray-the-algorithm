# GitHub Pages 静态试玩：已部署与后续维护

2026-12-01 16:55：源码main已公开：https://github.com/libra-sys/betray-the-algorithm 。最新运行代码提交为`36ecfb2`，Pages Actions [46611145247](https://github.com/libra-sys/betray-the-algorithm/actions/runs/46611145247)完成Linux全新npm ci、207项测试、build、artifact上传和Pages部署，均success。

实际静态入口：https://libra-sys.github.io/betray-the-algorithm/ 。公网浏览器验收由独立代理进行中，此处不冒称已通过。初次空仓/Pages404与首次CI失败是此前状态，不能继续作为当前结论；其原始记录不因此删除。

## 静态站提供什么

站点入口进入play.html?npc=offline；query/file初始offline且不探测API，本机普通HTTP默认auto不变。站点入口显著声明：浏览器本地频率预测、表格Q-learning与离线规则NPC。站点没有云端4B推理，不能访问访客本机模型。真正模型体验按START_HERE运行独立游戏HTTP服务和推理服务；魔搭空间待用户提供URL后另行部署，不能以Pages成功代替。

`index.html`为静态说明入口，`play.html`为内嵌资源的单游戏文件（约26MB）；Node不在静态服务器常驻。源脚本为`scripts/build-pages.mjs`，实际发布流程为`.github/workflows/pages.yml`；本说明不另维护一份容易过时的工作流副本。

## 后续最小更新步骤

1. 完成对应修改、针对性检查并提交main；确认发布commit身份，不上传私有env、work、模型权重或开发缓存。
2. 工作流按其paths规则自动触发；纯文档/测试改动可能不触发，必要时显式运行`gh workflow run pages.yml --repo libra-sys/betray-the-algorithm --ref main`。
3. `gh run list --repo libra-sys/betray-the-algorithm --workflow pages.yml --limit 1`获取实际run，再`gh run watch RUN_ID --repo libra-sys/betray-the-algorithm --exit-status`。成功只代表CI/部署步骤，不自动代表浏览器验收。
4. 读取`gh api repos/libra-sys/betray-the-algorithm/pages`取得实际URL；在公网浏览器核页面、进入游戏、加载、离线模式与原声解锁，记录版本、范围和异常。不能请求127.0.0.1来伪造云端真实模型。

Pages已经存在，后续不再重复POST创建站点。若遇组织策略或权限失败，只记录真实错误，不删除应用Host/Origin校验或扩大权限。

## 必须保留的许可与来源

构建脚本复制public内声明及许可，并保留根LICENSE。自编源码/文档MIT不覆盖全部角色美术。

- public/THIRD_PARTY_NOTICES.txt及单HTML内嵌Three.js许可。
- public/AI_ASSET_CREDITS.md、public/assets/PROVENANCE.md：AI标注、混元角色来源和已有权利声明；完整源码文档保留账户/输入及独立再许可边界。
- public/licenses/quaternius-universal-animation-standard-CC0-1.0.txt：实际重定向动作CC0全文。
- public/licenses/kenney-audio-CC0-1.0.txt：实际采用九条Kenney CC0声音，逐文件来源/摘要/处理见源码src/assets/audio/README.md；不可再称全部声音均为原创合成。

静态页面、源码公开、魔搭真实模型部署、正式交付文件与投稿是不同完成项，统一以FINAL_DELIVERY_CHECKLIST逐项记录。
