# AI生成资产与来源

本游戏的ZERO、ORACLE角色模型及菜单立绘、头像包含AI生成内容。游戏菜单亦明确标注“角色模型与立绘为AI生成”。

- 角色模型：用户使用腾讯混元3D生成并提供；项目随后进行了减面、蒙皮、骨骼绑定和动画加工。来源声明及官方输出权属条款核对见源码中的 `docs/HUNYUAN3D_ASSET_PROVENANCE.md`。
- 立绘、头像及界面视觉概念：使用image_gen生成并整理；各图来源与处理记录见 `src/assets/portraits/README.md`。概念图与实际游戏截图分别标示。
- 部分走跑与战斗动作：Quaternius Universal Animation Library Standard，CC0；重定向、过渡、支撑与局部变形修复由项目加工。完整CC0文本在 `licenses/quaternius-universal-animation-standard-CC0-1.0.txt`。
- 音乐与音效：场景音乐及未映射音效由项目程序合成。九条战斗碰撞/科幻反馈样本来自Kenney Impact Sounds与Sci-Fi Sounds，CC0 1.0 Universal，可商用且无需署名；文件映射、每条原始来源URL、SHA-256、处理记录和完整许可文本见 `src/assets/audio/README.md`、`src/assets/audio/LICENSE-Kenney-CC0.txt` 与 `public/licenses/kenney-audio-CC0-1.0.txt`。没有采样商业游戏音频，也没有配音。

项目自编代码和文档采用MIT许可；第三方许可、AI生成模型与插画的权利范围分别保留，不能据代码MIT许可推定全部美术均为MIT或CC0。腾讯混元3D网页输出的权利按其适用协议归用户或相应权利人，公开传播应保留必要AI标注和已有标识、声明。
