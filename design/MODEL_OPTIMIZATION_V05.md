# v0.5 角色模型减面记录

日期：2026-11-30。范围：ZERO、ORACLE 的静态几何优化与检查；不把此记录视为初绑或动作验收。

## 来源与保留

原始文件由用户提供，保存在 E 盘，未改写：

- ZERO：`E:/a音乐/系统UI音乐/20261130194525_2eca79fe.glb`
- ORACLE：`E:/a音乐/系统UI音乐/20261130195516_d75838bc.glb`

两份源文件均为单网格、单材质、无骨骼、无动画的 GLB。均包含 POSITION、NORMAL、TEXCOORD_0 和三张内嵌 4096×4096 JPEG。
几何重打包后重新读取原件的 SHA-256，与报告中的处理前摘要一致。

## 候选与取舍

| 对象 | 原始三角形 / 顶点 | 最初约2万面候选 | 选用保守候选 | 保守候选文件大小 |
|---|---|---|---|---|
| ZERO | 1,999,160 / 1,270,001 | 19,996 面 / 21,454 顶点 | 53,446 面 / 65,039 顶点 | 10,174,452 字节 |
| ORACLE | 1,991,648 / 1,303,540 | 19,990 面 / 20,413 顶点 | 68,456 面 / 79,901 顶点 | 10,187,836 字节 |

最初目标为2万面、上限3万面。约2万面版本使用了 `Permissive`，虽然原 UV/法线顶点值及纹理文件保留，但 ORACLE 实际渲染在脸、头发、衣服和腿部出现严重三角碎花。
关闭法线贴图后碎花仍存在，因此不能把“纹理哈希相同”当作贴图外观正常的证明。现象与放宽接缝约束后改变面内 UV 插值一致；本次没有逐边确定每处失真的原因。
该版本已经否决，留在 `work/*-lowpoly.glb` 仅供追溯，不应进入主包。

负责人随后明确批准以外观优先，接受5万至8万面候选。选用文件为：

- `work/zero-seam-preserved.glb`
- `work/oracle-seam-preserved.glb`

这两份均超过原3万面上限，不能宣称完成了原始面数预算。它们是本次调整预算后可继续初绑的静态候选。

## 处理方式

使用 `scripts/optimize-character.mjs` 与直接声明的 `meshoptimizer@1.1.1`。
采用 `simplifyWithAttributes`，位置、法线、UV 一起参与误差约束；没有使用 `simplifySloppy`。
选用保守候选只使用 `Regularize`，请求误差上限为0.005，没有启用 `Permissive`。
`compactMesh` 后重新写入索引、顶点流、accessor 和 bufferView，保留材质与内嵌纹理引用。

可复现命令示例：

```powershell
node scripts/optimize-character.mjs "E:/a音乐/系统UI音乐/20261130194525_2eca79fe.glb" "work/zero-seam-preserved.glb" --max 80000 --preserve-seams
node scripts/optimize-character.mjs "E:/a音乐/系统UI音乐/20261130195516_d75838bc.glb" "work/oracle-seam-preserved.glb" --max 80000 --preserve-seams
```

脚本默认不启用 `Permissive`，若无法在保守约束内达到上限便报错。高风险模式必须显式指定 `--allow-permissive`。
默认拒绝输出到原件路径，也拒绝覆盖已存在输出；需要重做时应优先使用新版本文件名。
报告中的 achievedError 是 meshoptimizer 的加权属性误差指标，不是每个表面点的世界距离上界，也不是无损承诺。

## 已完成的静态检查

- 重新解析 GLB、检查 chunk、bufferView 与索引范围，顶点数据未发现 NaN/Infinity。
- POSITION、NORMAL、UV 顶点数对应，Three.js GLTFLoader 实际解析几何成功。
- 三张4K JPEG 的内容摘要与各自原件完全一致；也通过 Windows 图像解码读取了六张源纹理的4096×4096尺寸。
- 选用保守候选保留原贴图内容；此结论不自动适用于后续另行缩成2K的贴图。
- 原始模型包围盒约1.14米高，保守版未出现整体压扁或大范围尺寸变化。
- 脚本测试覆盖交错顶点流、无用顶点压缩、重建对齐、纹理字节、拒绝覆写原件与默认禁用 Permissive。

详细记录：每个 GLB 旁的 `.report.json`、`work/character-optimization-review.json`、`work/lowpoly-texture-decode.json`。

## 已完成的实际渲染检查

使用 Three.js 的相同检查灯光、镜头与材质配置，对原件和保守候选比较，读取实际屏幕截图：

- ZERO：`work/zero-original-front.png`、`zero-original-three.png`、`zero-original-back.png` 与 `zero-seam-front.png`、`zero-seam-three.png`、`zero-seam-back.png`。
- ORACLE：`work/oracle-original-front.png`、`oracle-original-back.png` 与 `oracle-seam-front.png`、`oracle-seam-three.png`、`oracle-seam-back.png`。
- 否决证据：`work/oracle-low-front.png`、`oracle-low-side.png`、`oracle-low-no-normal.png`。

在检查过的正面、三分与背面视角中，保守版的脸、发型、衣服识别特征完整，没有约2万面版本的大块三角碎花。局部衣料折线、细小轮廓及表面细节仍可见减面差异。
此结果支持继续初绑，不代表所有镜头、光照或运动形变已经通过验收。

## 尚未完成的范围

- 本记录不确认自动初绑质量，不确认肩肘、手指、髋膝、长发和长衣摆的权重正确。
- 需要继续检查实际 Idle、Run、Attack、Cast、Hit 等动作的形变、脚底和工具挂点。
- 最终2K初绑包还需检查实际文件，而不是套用静态候选报告。
- `tests/character-assets.test.mjs` 为最终 `src/assets/models/zero-rigged.glb` 与 `oracle-rigged.glb` 提供骨骼、真实权重、索引、UV、2K JPEG、动画及体积约束；这些文件未生成时测试应失败，不能跳过后宣称通过。
- 即使契约测试通过，也仍需游戏内实际运动、相机与灯光验收，不能据此宣称达到高质量成品绑定。
