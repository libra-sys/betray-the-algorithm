# V15 DoubleSlash 窄门独立复审

时间：2026-12-01 14:28，北京时间。**结论：PASS，仅关闭DoubleSlash上一轮P1身体阅读缺陷，允许以这套动作质量继续扩展家族；不代表整个Demo READY。** 其余六基础/五Echo仍沿用v14，未在本报告获得通过。

## 候选与取证

只读冻结`work/v11/v15-double-gate-1424`；模型实核SHA256 `633316e447cafb2213b1a3ddad782a9b39bfe4c1fd9bf99bb0fa062a71423939`、7511580字节。默认导入v15，浏览器activeState=`enemy-double-slash`、activeClip=`DoubleSlash`、motionRevision=`v15-cc0-full-body`，23骨21片段、activeDuration=1.5416666269秒，contactMapping source/actual均[.8,1.3]、mode=exact。哈希、来源和触点仅用于确认候选，视觉结论来自真实身体表现。

独立8953、全新Chrome9462/profile；等ZERO/ORACLE双model ready，实际鼠标开始、真实J键后站定自然承受Boss。未按G、未fixture/advance/改生命或位置/强制招式。正常时钟保存1307连续原始帧与约100ms状态；meta记录resumes=[]、errors=[]，screen=play且tick从45推进至1336。

完整证据绝对路径：`C:/Users/吴海睿/.codex/visualizations/2026/11/30/01a22b96-6762-78c2-8dfc-f9694214642a/independent-v15-double/`。包含`natural.mp4`、`frames/`、`states.json`、`meta.json`、`double-sheet.jpg`、`double-peak-sheet.jpg`和`double-repeat-sheet.jpg`。状态与帧按绝对时间戳匹配，条带附近允许约一个状态采样间隔误差，逐帧原件和时间戳保留。

## 实际完整两击

- plan.kind=double-slash，id2起tick249，actual enemy-strike 2:0@297、2:1@327，各8伤；取样windup252–291、execute298–335、recover343起。默认实机原帧223—360覆盖蓄势、两击和收势，关键峰值附近原帧262—314。
- 重复plan id5起tick771，actual enemy-strike 5:0@819、5:1@849，各8伤；取样windup783–818、execute827–853、recover866起。原帧740—869包含自然接近和完整重复。

## 身体阅读判断

这一版出现了足以改变上一轮判断的全身主形：进入拳架时曲膝、错脚、身体侧转；第一击由躯干侧向转出带肩送拳，随后手臂回收而重心仍保留进攻准备；第二击从另一侧旋转送肩，身体朝向与第一击有清楚差异。头、胸、髋和屈膝一起参与，已经可以从人物身体识别两次输出，不再主要依赖两道光弧。第二次自然二连同样可见，排除单次偶然姿势。

相较v14，旧“近乎直立站定、只前臂换向”的P1可在此DoubleSlash范围关闭。收势能够回落到稳定姿态，未见整段滑行或突然大幅位置跳变；本次覆盖中未见旧巨大蒙皮尖刺、衣摆长三角或头发贯穿场景。

仍有可打磨项：拳架中间保持时间略长，回到公共Recover略偏中性；身体冲量并非高预算动作游戏层级。但在本次商业Demo窄门上不再构成阻止扩展的主要缺陷，不为追求更高规格推倒已通过项。

## 边界与资源

本报告不接受其余六基础和五Echo，不复写v14整体NOT_READY结论。需要后续逐家族实际战斗复审；用户真人最终接受仍独立保留。

审核观察包括浏览器真实流程、连续原始帧和密集条带，正常时间轴MP4已保存；不冒称真人持续实时音画或主观手感验收。未涉及NPC、原声、性能或主线通关。

取证Chrome已自行关闭，独立8953服务已关闭，等下一个明确候选。
