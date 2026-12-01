# 背叛算法 · 第零号裁决庭

**BETRAY THE ALGORITHM** 是在浏览器运行的第三人称3D动作短篇：留下习惯，让先知锁定预测，再改变行动，用真实命中的反证撤回它对你的裁决权。

当前版本 **1.2.0**。单场地、单Boss、完整短篇主线。最终整合验收以独立报告为准，不承诺比赛评分。尚未公网部署、尚未正式投稿。

## 试玩与运行

完整安装、独立HTML、本地4B、离线模式和操作说明见 [中文运行说明](START_HERE.zh-CN.md)。需要 Node.js 22.12+。

```powershell
npm.cmd ci
npm.cmd run dev -- --port 8897 --strictPort
```

打开 http://127.0.0.1:8897 。未配置推理服务时，NPC明确使用离线规则对话。

```powershell
npm.cmd test
npm.cmd run build
```

构建后 dist/背叛算法.html 内嵌资源，可直接用桌面Chrome/Edge打开；需要WebGL2。独立HTML不包含推理服务，使用离线规则NPC；战斗行为预测与表格Q-learning仍运行。HTTP生产服务和模型接入见运行说明。

## 怎样完成主线

1. 在录痕区域用实际行动留下习惯，观察先知锁定的预测和地面预警。
2. 锁定后改变策略，让反制落空，取得反证。
3. 用反证回写或终式实际命中，逐层达到核心护盾门槛并撤回三份权限。
4. 击破核心后，沿庭后亮线实际走过出口进入结算。

| 操作 | 功能 |
|---|---|
| WASD / 方向键；右键拖动；滚轮 | 移动；转镜头；缩放 |
| J；H / 按住后松开H | 三连普攻；重击 / 蓄力，支持J-H、J-J-H派生 |
| K / 空格；F；按住G；L | 闪避；振刀；防守；佯攻 |
| U；O；P；I | 录痕；断链；反证回写；终式 |
| Esc | 暂停 / 关闭当前阅读界面 |

极限闪避后再按J、成功振刀后再按J、防守后J/H等派生由实际战斗状态触发。另有150秒学习实验，区分训练与冻结测试；更多样经历不保证后测成绩提升。

## AI实际参与什么

战斗使用近期行为概率与表格Q-learning调整反制倾向，提前锁定方案，不读取未来输入。聊天可选本地Qwen3-4B-Instruct-2507，经服务端兼容接口调用；角色记忆、信任、警戒和当前战局参与生成，模型只提议行动，独立规则校验后才改变世界。

ZERO记录承诺，档案员交付证言，ORACLE在实际撤权后接受公开复核。聊天不能跳过三权、核心击破和真实出口。模型失败或超时明确回退离线。权重不随源码分发，复现见 [本地4B说明](docs/LOCAL_QWEN4B_REPRODUCE.md)。

## 验证与限制

- [评分证据](design/contest-20261201/SCORE_EVIDENCE.md) · [创作手记](design/contest-20261201/CREATION_DIARY.md) · [AI证据](design/evidence-v12/NPC_EVIDENCE.md)
- [独立质量审核与历史](design/COMMERCIAL_DEMO_REVIEW.md) · [V16演出复审](design/V16_INTEGRATED_PRESENTATION_REVIEW.md) · [真实按键派生检查](design/V12_REAL_DEFENSE_BRANCHES.md)
- 自动按键、程序检查、浏览器画面、独立演出审核与真人体验分别记录。肩领局部接缝为已知P2；未实现指骨、面部与真实布料物理。真实手机硬件、GX10、Docker容器和公网部署尚未验证。
- 先前开发记录保存在 [历史README](docs/README_HISTORY_V11_V14.md)，不作为当前版本接受。

## 许可

自编代码和文档采用 [MIT](LICENSE)。**MIT不覆盖全部角色、插画和第三方资产。** 用户提供的腾讯混元3D角色、AI插画、Quaternius CC0重定向动作和依赖分别见 [资产权利说明](docs/ASSET_RIGHTS.md)。权重和推理引擎遵循各自许可。商业游戏仅作分析参考，不分发其动作或美术文件。
