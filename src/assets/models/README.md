# 当前运行角色模型

默认入口由 `src/arena3d-view.ts` 导入以下资源。当前 ORACLE v16-seamcut 为全家族待独立复审候选；只有 v15 的 DoubleSlash 已专项通过，不把此前窄门结论扩大为整体通过。

| 文件 | 三角形 | GLB顶点 | 骨骼 | clips | 字节 |
|---|---:|---:|---:|---:|---:|
| zero-combat-v13.glb | 53,444 | 65,073 | 20 | 34 | 7,553,916 |
| oracle-combat-v16-seamcut.glb | 68,449 | 80,108 | 23 | 21 | 7,389,544 |

SHA256：

- ZERO：`4098d7abce045b813d1754aa275171af4e1a5a12ce96bc8ed79582784fe7563d`
- ORACLE：`398c50cc9b1a01aa631653e2cea0518b31095967daffb784b30422d4bd325a5a`

运行归一化身高为 ZERO 1.70m、ORACLE 1.85m。短刀、机械光环在游戏中独立挂载。骨数包含两根衣摆骨；没有独立手指骨、面部控制或真正的布料/头发物理。

## 动画来源与实际接入

两角色 `Walk`、`Run` 来自 Quaternius Universal Animation Library **Standard / CC0 1.0** 的 `Walk_Loop`、`Jog_Fwd_Loop`，经过目标骨架重定向与跑步腾空调整。运行时按真实位移同步步频，保留这些片段的全身动作。ZERO 的 `RunLegacy` 仍是项目旧动作；其余32段项目身体曲线与接触元数据保留。

ORACLE v15/v16 战斗片段也使用该 **CC0动画库**，不能再称它们完全由本项目原创：

- `DoubleSlash`：`Punch_Enter → Punch_Jab → Punch_Cross`，其 v15 身体、发骨曲线及接触元数据在 v16 中逐字节保留。
- `Slash`：`Punch_Enter/Punch_Jab`；`Lunge`：`Punch_Enter/Punch_Cross`，不叠加源RootMotion。
- `DeleteLine`：非RootMotion版 `Sword_Attack`。
- `AuditCast`、`SealArchive`、`DoubleInquiry`：`Spell_Simple_Enter` 上肢形态，叠加 `Punch_Jab/Cross` 全身转移与有界 `Jump_Land` 屈膝；升手、下压、镜像及转换由项目分层编排。
- `SlashEcho`、`LungeEcho`、`AuditCastEcho`、`DeleteLineEcho`、`SealArchiveEcho`：上述家族的全身反向续击，服务于真实敌方计划追加的第二个命中。
- `Recover`：反向 `Punch_Enter` 加先后回收后/前脚；其余 `Idle/Cast/Hit/Exposed/Stagger/Defeat` 沿用项目旧辅助动作。

`src/model-adapter.ts` 按实际计划触点数量选择基础/Echo片段，将每个 `contactTimes` 逐一映射到真实命中tick；不改变预警、锁定位置、碰撞和物理计划。数量不符明确诊断 `count-mismatch`，不再用 `min()` 静默丢掉追加击。

## 模型修复与版本边界

保留原v15模型、已通过DoubleSlash、发骨控制、35个后中心衣摆修正和CC0步态。v16新增审计触发的局部窄带权重修复。发束/衣领真实融合接缝另复制136个Blender顶点，使两侧独立蒙皮；**删除面数为0，原68,449个面全部保留，所有原顶点坐标和逐角UV保持不变，原角法线恢复**。GLB顶点数另包含导出UV/法线角点分裂，不能直接等同于Blender顶点数。

身体曲线与步态保真不等于权重未变：v16的权重已有额外局部修复，不能继续声称WEIGHTS与v15全字节相同。接缝在动作下的可见性、全家族连续阅读和已过Double的蒙皮回归由最新独审决定。

制作与可回退记录位于 `work/rig-repair-v13/`：`retarget_oracle_v16.py`、`repair_v16_fusion.py`、`split_v16_hair_seam.py`；元数据及未改片段保真入口为 `scripts/finalize-v16-seamcut-models.mjs`。旧 `*-rigged.glb` 与 v11/v12/v13b/v14/v15 是历史/回退资源，不是上表默认。

## 许可与权利边界

- 作者：[Quaternius](https://quaternius.com/)。标准版来源：[Universal Animation Library](https://quaternius.itch.io/universal-animation-library)。许可：[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)。随库取得的完整许可见[项目许可文件](../../../public/licenses/quaternius-universal-animation-standard-CC0-1.0.txt)，并列入[第三方声明](../../../public/THIRD_PARTY_NOTICES.txt)。
- ZERO、ORACLE原身体模型由用户使用**腾讯混元3D生成**，原文件为 `20261130194525_2eca79fe.glb`、`20261130195516_d75838bc.glb`，原件未覆盖。已核官方网页协议第5.3条输出权属，以及第3.3/3.6条AI生成标注要求；具体账户、输入材料及附加条款边界见[混元3D资产来源与权利说明](../../../docs/HUNYUAN3D_ASSET_PROVENANCE.md)。角色美术未改授MIT或CC0，动画库CC0不授予其额外权利。
- meshoptimizer、three.js的MIT许可分别适用于工具/引擎代码，不代表所有角色美术为MIT。

片段数量、构建/规则测试或制作截图均不代表商业质量通过。实际连续表现、独立复审与用户最终接受是独立环节，以 `design/` 最新独审记录为准。

