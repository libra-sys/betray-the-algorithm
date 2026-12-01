# ORACLE 自动初绑检查记录

日期：2026年11月30日。检查对象：`oracle-rigged.glb`，SHA256 `ce8defaea8a1d152e02c8418063ada8b2f05e5da0b981143c1eb8145e3f3d2ba`。这是可运行的自动初绑候选，不是最终角色绑定验收。

## 来源与取舍

用户原件：`E:/a音乐/系统UI音乐/20261130195516_d75838bc.glb`。原模型约199万三角面、130万顶点、单Mesh单材质、无skin或动画，3张4K JPEG内嵌贴图。正面为+Z，Y向上，脚底约0，高1.143m；已真实浏览器检查正面、背面。

20k减面版本出现明显碎三角贴图花斑，禁用normalMap后仍存在，已拒绝作为当前绑定输入。使用保守保缝版本`oracle-seam-preserved.glb`：68,456三角面、79,901顶点。该版本超出首版3万面预算，不能标成合格20k低模；后续需更合适的低模源、重拓扑或正确重烘焙。

## 真实结构

- 1个SkinnedMesh、1个glTF skin、21个命名关节，包含躯干、双臂、双腿与HairRoot/Mid/Tip。
- JOINTS_0/WEIGHTS_0覆盖全部79,901顶点；越界关节与非法权重均为0，最大权重和误差4.47e-8。
- 21份inverseBindMatrices；层级无环、节点单父关系有效。
- 原POSITION/NORMAL/UV与内嵌三张贴图不因绑定重编码；贴图SHA与保守输入逐字节一致。
- Idle 4s、Cast 2s、Hit 0.55s、Exposed 1.4s；真实骨骼rotation轨道，不是平面图切换。

## 分类与修复

使用UV采样颜色、位置与低模表面测地距离，区分黑色长发、白衣摆和袖臂。单纯空间阈值曾把部分袖口绑到腰部、黑袖口绑到长发，实际Cast出现帐篷状拉扯；该轮已被拦截。

当前版本将袖口按表面拓扑连通与距离归入臂链，并修正前置臂骨坐标；大范围袖口到腰部拉扯已消除。Cast保留约40度上臂抬起与小幅前臂运动，不通过动画归零掩盖问题。宽袖腋下与局部衣服折面仍较粗，个别交叠需要人工权重精修。

## 实际多姿势检查

独立Three.js/官方GLTFLoader页面加载实际GLB，确认`isSkinnedMesh=true`、21关节与4 clips，页面未出现运行错误。检查的是独立模型预览，不是主游戏集成或最终用户手感验收。

- `oracle-rig-idle-front.png`：Idle 0.5s。
- `oracle-rig-cast-front.png`：Cast 0.9s正面。
- `oracle-rig-cast-side.png`：Cast 0.9s侧面，可清楚观察抬臂前伸。
- `oracle-rig-cast-back.png`：Cast 0.9s背面，长发与衣摆主体保持轮廓。
- `oracle-rig-hit-front.png`：Hit 0.25s。
- `oracle-rig-exposed-front.png`：Exposed 0.6s。

检查页对原材质使用中性非金属灯光以便观察，不等于已验收生产Toon材质。模型预览地址为`http://127.0.0.1:8789/?model=rigged`（需运行work/oracle-review-server.mjs）。

## 接入边界

可作为自动初绑原型候选，保留明确标签。尚无指骨、脸部表情、布料/头发物理，也没有完整跑步、翻滚、深蹲或极限姿态验收。ORACLE的4个有限上半身动作不代表ZERO整套战斗动作已经适用。

根节点使用源模型单位，游戏导入可按目标1.85m归一化。主负责人需从本记录对应的最终SHA重新生成2K贴图版；旧的2K初绑产物已经过期。实际游戏方向、骨骼clip映射、事件反馈、镜头与性能仍须在主游戏接入后检查。
