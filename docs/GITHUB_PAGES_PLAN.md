# GitHub Pages 静态试玩发布准备（未执行）

2026-12-01只读核验：`libra-sys/betray-the-algorithm`已存在且public，当前凭据具有admin/push权限；Actions已启用且allowed_actions=all。分支列表为空，仓库尚无commit。has_pages=false；GET Pages接口返回404，表示尚无站点，不能据此认定创建权限不足。本轮未发网络写请求、未改分支、未创建工作流或站点。

GitHub CLI已可调用仓库和Actions读取接口；不需要魔搭空间URL即可准备此静态入口。期望地址为 `https://libra-sys.github.io/betray-the-algorithm/`，这是预期URL，未部署也未验证可访问。

## 发布内容与边界

正式构建的单文件当前约25.85MB，包含WebGL游戏资源。仅发布一个说明入口index.html和play.html游戏文件即可，避开项目路径下的资源绝对URL问题，不需要Node常驻服务器。浏览器首次需下载该文件；不能把页面成功加载直接当作游戏完整验收。

入口显著说明：**静态试玩只使用浏览器本地频率预测、表格Q-learning和离线规则NPC。此站点不连接开发者或玩家本机4B模型，不提供云端真实模型对话。** 真模型体验按源码START_HERE启动游戏HTTP服务和单独推理服务；以后魔搭上线另给实际URL，不覆盖本声明。

从HTTP静态页打开play.html时，NPC状态接口不会成为真实推理服务；当前客户端会明确回退离线，不需要也不应开放跨源到127.0.0.1的请求。

## 实施顺序（由主负责人在最终检查和commit后执行）

1. 完成最终音效/素材来源声明、程序检查、构建和正式源码commit/push；先确认main有提交，再启用Pages。发布的工作流会从该commit重建，不直接上传工作区未冻结内容。
2. 将下方工作流存为`.github/workflows/pages.yml`并随最终源码提交；不要将私有env、模型权重或work加入仓库。
3. 使用本机已有授权创建Actions型Pages配置，命令为 `gh api --method POST repos/libra-sys/betray-the-algorithm/pages -f build_type=workflow`。这是尚未执行的网络写操作；若遇权限/组织策略拒绝，仅记录原错误和范围，不删除Host/Origin防护、不扩大权限排查。若已被主负责人先创建，则只读GET后复用设置，不重复POST。
4. push包含工作流的main，或运行 `gh workflow run pages.yml --repo libra-sys/betray-the-algorithm --ref main`。用 `gh run list --repo libra-sys/betray-the-algorithm --workflow pages.yml --limit 1` 找真实run，再 `gh run watch RUN_ID --repo libra-sys/betray-the-algorithm --exit-status`。
5. 用 `gh api repos/libra-sys/betray-the-algorithm/pages` 获取实际html_url。访问说明页，明确看到静态/离线声明；进入游戏，检查加载、用户手势解锁原声、离线NPC标识、主要流程及许可链接。只有真实验证后填公开体验URL；记录commit、run与页面证据。Pages可用不等于魔搭部署或真实模型云端可用。

## 最小工作流草稿

以下只复制生产单HTML与许可/来源说明；不会把源码、历史证据或模型权重部署成网站。先确认最终新增音效的许可已补入public，若实际文件不在该路径，按最终许可位置补复制。

```yaml
name: Static offline demo
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: github-pages
  cancel-in-progress: false
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: npm
      - run: npm ci
      - run: npm run build
      - name: Prepare offline demo and notices
        shell: bash
        run: |
          mkdir -p _site/licenses _site/docs/provenance _site/assets
          cp dist/背叛算法.html _site/play.html
          cp LICENSE _site/LICENSE
          cp public/THIRD_PARTY_NOTICES.txt public/AI_ASSET_CREDITS.md _site/
          cp -R public/licenses/. _site/licenses/
          cp node_modules/three/LICENSE _site/licenses/three-MIT.txt
          cp docs/ASSET_RIGHTS.md docs/HUNYUAN3D_ASSET_PROVENANCE.md _site/docs/
          cp docs/provenance/HUNYUAN3D_WEB_TERMS_20261201.json _site/docs/provenance/
          cp public/assets/PROVENANCE.md _site/assets/
          cat > _site/index.html <<'HTML'
          <!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>背叛算法 · 静态离线试玩</title><body><h1>背叛算法 · 第零号裁决庭</h1><p><strong>这是静态离线试玩：本地行为预测、表格Q-learning和规则NPC。此页面不能连接本机4B模型，不提供云端真实模型对话。</strong></p><p>桌面Chrome/Edge需WebGL2。游戏文件约26MB，首次加载请等待。点击开始后启用原声。角色模型与立绘包含AI生成内容。</p><p><a href="./play.html">开始离线试玩</a> · <a href="https://github.com/libra-sys/betray-the-algorithm">源码与本地真实模型运行说明</a></p><p><a href="./THIRD_PARTY_NOTICES.txt">第三方许可</a> · <a href="./AI_ASSET_CREDITS.md">AI资产来源</a> · <a href="./docs/ASSET_RIGHTS.md">资产权利范围</a> · <a href="./LICENSE">源码MIT许可</a></p></body></html>
          HTML
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
```

## 必须随静态站保留的声明

- 根LICENSE：仅自编源码与文档MIT，不把美术改授MIT。
- public/THIRD_PARTY_NOTICES.txt及完整Three.js MIT；单HTML内也已嵌入Three.js许可。
- public/AI_ASSET_CREDITS.md、public/assets/PROVENANCE.md及混元来源/权利说明：保留AI标注和已有声明，输出权属与独立再许可边界不混同。
- public/licenses/quaternius-universal-animation-standard-CC0-1.0.txt：动作来源和完整CC0文本。
- 新公共音效库：最终实际采用文件的来源、作者、适用许可及必要完整许可文本；由接入代理落地后再核。当前旧AUDIO_LICENSES/AI_ASSET_CREDITS的“全原创合成”表述不能在采用外部采样后原样发布。

本方案没有创建Pages站点、提交工作流、推送分支或声明真实模型上线。
