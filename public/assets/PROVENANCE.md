# 背叛算法 美术与依赖来源

v0.4 当前入口采用 Three.js 真第三人称舞台、立体女性 Mesh 动作代理与三档Toon材质。场景和代理由 `src/arena3d-view.ts`、`src/arena3d-actors.ts` 程序搭建；无需外部角色图片或纹理。WebGL不可用时明确提示，当前入口没有Canvas降级。

V07女性角色概念与三视图由内置image_gen生成，实际参考范围和提示词保存在 `design/character-cel-v07/README.md`。用户提供的画风图片只作为线稿与平涂表现参考，未沿用其中角色设计。三视图不是GLB；用户生成的最终模型与动画尚未收到。

Three.js遵循MIT授权，网页附带THIRD_PARTY_NOTICES.txt，单文件HTML内也保留授权文本。旧角色PNG和旧渲染源码保留于项目历史设计中，未用于当前默认人物。

## 以下为v0.3历史来源记录

v0.3 曾采用 Three.js 立体舞台与二次元透明角色图；WebGL 不可用时切换到 Canvas 基础兼容画面。

- 默认场景：`src/three-render.ts` 原创程序搭建的实验站，使用几何体、材质、灯光和粒子。
- 默认角色：`src/assets` 中四张 PNG 由内置 image_gen 生成。实际提示词、参考图、透明度检查见 `design/visuals/ASSET_GENERATION_V03.md`。
- 模型参考：两名角色的三视图由内置 image_gen 生成，见 `design/model-references/README.md`；参考图不等于已经生成或导入3D模型。
- 依赖：Three.js 使用 MIT 许可证，随网页附带 `THIRD_PARTY_NOTICES.txt`，单文件 HTML 内也保留其授权文本。

## 基础兼容画面

兼容场景与角色由 `src/render.ts`、`src/puppets.ts` 使用 Canvas 2D 原生矢量路径和基础图形实时绘制。

- 作者来源：本项目原创程序绘制，无外部图片、字体、纹理或第三方角色素材。
- 角色造型：ZERO（银灰短发、黑白实验服、青色识别灯）与 ORACLE（黑发、红瞳、机械光环）的简化二次元剪纸风原创实现。
- 场景：实验观察站、横版地面、角色投影和战斗标记均为 Canvas 程序绘制。
- 授权记录：没有引入需单独授权的外部美术素材，本说明不额外限制用户对项目的使用。后续替换/加入任何外部资产时，须在此记录来源、许可和改动；开发依赖遵循各自的许可证。
- 视觉边界：早期高细节视觉概念图仅作方向探索，不是本场景或角色的实机素材来源。

## v0.5 当前资源

当前人物已替换为用户提供的ZERO与ORACLE GLB，原件未修改。游戏内置的是保守减面、2K纹理与自动初绑的派生资源，来源和摘要见src/assets/models/README.md；独立短刀与光环由程序几何制作并挂骨。当前代理只作加载/失败回退，v0.4默认Mesh代理说明为历史。动作是程序化初始曲线，非动捕或人工成品绑定。meshoptimizer仅用于离线开发管线，遵循MIT授权；不在运行时从外网下载。

