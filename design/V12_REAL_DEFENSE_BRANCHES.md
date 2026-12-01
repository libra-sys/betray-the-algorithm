# V12 真实键盘防御与派生检查

对象：`work/v11/v16-family-candidate-1523` 冻结源。独立服务 8955，关闭 HMR，缓存写在冻结目录外；独立 Chrome 用户目录与 CDP 9475。

## 方法与证据边界

使用正常时钟、实际界面开始/暂停/重新开始、CDP 键盘按下和松开。仅调用 `snapshot()` 读取状态；未调用 start/manual/advance/fixture 等测试入口，未改血量、资源、权限、敌人计划或游戏规则。每个案例通过实际重新开始回到正常初始状态。

F 与极限闪避使用只读 nextHit 时间提前约 4–8 tick 输入，因此属于自动化开发检查，**不能当作真人游玩、独立视觉审核或完整通关验收**。没有独立闪避反击按钮；K 松开后重新按 J。

首轮 10 个案例均一次成功；补充接触日志轮另一次完整运行，10 个案例也均一次成功。无隐藏失败或重试，无运行时异常。脚本启动时错误查询不存在的 loaded 标志导致就绪轮询等待 30 秒后再等待 4 秒；实际开始后明确校验 screen=play 且 tick 推进，未将菜单静止状态计作通过。

## 防御检查

|实际输入/前提|move-start / moveId|ZERO activeClip|真实防御与接触记录（补充轮）|
|---|---|---|---|
|F 成功后松开，再新按 J|riposte|Riposte|tick147 parry，敌击伤害0；tick153 命中27|
|按住 G 实际格挡，松开后新按 J|guard-counter|GuardCounter|tick147 guard，承受3；tick155 命中17|
|按住 G 实际格挡，松开后 H|guard-heavy|GuardHeavy|tick147 guard，承受3；tick166 命中28|
|攻击前 K，真实极限闪避后新按 J|dodge-counter|DodgeCounter|tick147 perfect-dodge，敌击伤害0；tick153 命中34|

## 进攻派生检查

|实际输入|move-start / moveId|ZERO activeClip|派生 impact（补充轮）|
|---|---|---|---|
|J-H|thrust|Thrust|tick34 命中16|
|J-J-H|sweep|Sweep|tick65 命中21；此前 light1/2 真实命中4/6|
|H 按住650ms后松开|charged-heavy|ChargedHeavy|tick57 命中35|
|K 后新按 J|dash-attack|DashAttack|tick13 命中13|
|U 后新按 J|skill-follow|SkillFollowup|tick43 命中18；此前 skill 命中20|
|O 领域内 H|frost-shatter|ChargedHeavy|tick60 命中24；O 的 field impact 本身为 false/0，不能冒充直接攻击命中|

`frost-shatter` 使用 `ChargedHeavy` 动画属于当前实际映射，本报告保留这一事实，不将技能名当成独立动画名。

## 文件

- 首轮原始状态/日志：`evidence/v12-real-defense/branches.json`
- 补充轮 early clip 与 lateGame 接触日志：`evidence/v12-real-defense-impact/branches.json`
- 两目录各有4张防御截图；截图均来自实际键盘运行，无视频。
- 执行脚本：`work/rig-repair-v13/check-real-defense.mjs` 与 `check-real-defense-impact.mjs`
- 独立服务配置：`work/rig-repair-v13/vite-defense-qa.config.ts`

未修改模型、适配器、规则、UI或冻结目录；未运行完整构建或扩大测试。本报告仅证明列出的输入分支、真实防御事件、moveId、动画选择及接触结果。
