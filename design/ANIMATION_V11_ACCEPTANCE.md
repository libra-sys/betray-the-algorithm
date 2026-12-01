# V11 骨骼与动作专项验收

状态：候选已接入开发入口，等待独立实战复审。本文的规则与资产检查不代替完整战斗、主观手感、真人验收或商业Demo总验收。

## 范围与保真

本轮只修改动画数据、动画播放适配和可恢复的右手握持变形。没有修改用户E盘原始模型，没有覆盖已交付v1.0 HTML/zip。模型原始网格、骨架、权重、逆绑定矩阵、UV、内嵌纹理和材质结构由保真测试逐项对照V09清单，原始剪辑全部保留。

| 资产 | 只读回滚基线 SHA256 | 当前 runtime SHA256 | 大小 |
|---|---|---|---|
| ZERO | b6927054c78b4604ad68472aa0c66507a1c5d1efab3245dee4e0a7a06e43c5ff | 4ad6cc46c56ca809e53e2f27c524f3caa16b857aa8a64db821d04fe3d218411b | 6,701,212 bytes，32 clips |
| ORACLE | 2ac23ab1a740f480f526cbd69f677da0089bd05eeea8125723073cbff59afa36 | 503262cd79ec68203dae92b22d9353e6941b422618146659edf4e11c62b62eeb | 7,498,740 bytes，14 clips |

回滚基线在 `work/animation-v11/baseline/`。候选在 `work/animation-v11/*-candidate.glb`，接入位置为 `src/assets/models/*-rigged.glb`。二者每角色均小于8MiB。

## 发现和修复

- 原J1/J2/J3实际蒙皮脚顶点最低分别穿地3.90/4.33/5.27cm；原ORACLE Hit穿地1.70cm。对源蒙皮足部顶点每60Hz采样，追加Root仅Y方向的地面修正，不引入XZ位移。
- 原H蓄力缺少可见持势；新增循环ChargeHeavy。原防守移动没有步态；新增GuardMove短步循环。普通Guard同时收拢双臂。
- 非J攻击原下肢大多静止；为Thrust、Sweep、Heavy、DodgeAttack、Riposte、GuardCounter、SkillFollowup、DashAttack、DodgeCounter、StaggerPunish增加髋/膝与躯干重量转移。
- ChargedHeavy、GuardHeavy拥有单独动作，避免不同起手比例共用Heavy。
- U/O/P/I分别使用RecordField、VeilField、ProofRewrite、RevokeVerdict，拥有独立施术剪辑，不继续共用Skill。
- ORACLE七招分别使用Slash、DoubleSlash、Lunge、AuditCast、DeleteLine、SealArchive、DoubleInquiry；双斩与双重审问各有两个源接触点。
- 动画整体缩放曾随追加审计命中延长而拖慢首次出手。第五参数`timing: { contacts: number[] }`将每个真实命中时刻映射到剪辑内的`contactTimes`，起手/逐击/恢复分段计时。原四参数API继续兼容，MoveDefinition和物理判定不变。
- 突刺初版实图发现刀尖向下，已校为向前的接触姿态，见`Thrust-side-v11-final.png`。
- 原刀柄偏离掌心、手指张开；使用仅针对右手远端权重顶点的可恢复morph并调整附件位置。近景`hand-close-current.png`可见右手包握刀柄。左手防守张掌是另一只手；没有以此代替右手检查。该模型无独立手指骨，此修正不是完整手指动画系统。

## 对照与证据

| 项目 | 结果 | 证据/边界 |
|---|---|---|
| 资产几何/骨架/蒙皮/纹理保真 | PASS | `tests/combat-animation-refinement.test.mjs` |
| 循环蓄力/防守走步、同招重播、逐击时序 | PASS | adapter 12项测试 |
| 当前构建类型检查 | PASS | `npm run check` |
| 60Hz单剪辑足部穿地 | PASS | `foot-comparison.json`；ZERO最低−7.24e−9m，ORACLE−1.13e−8m，数值误差量级 |
| 实际GLTFLoader读取contacts与七招adapter姿态比对 | PASS | `browser-contact-timing.json`；真实runtime资产、60Hz推进，胸与双上臂接触姿态误差最大约0.028度 |
| 全剪辑实时运行记录 | 已录 | `zero-candidate-all-clips.webm` / `oracle-candidate-all-clips.webm`；独立检视页，无战斗判定，不冒充实战 |
| 突刺侧视与右手握柄近景 | 已观察 | `Thrust-side-v11-final.png` / `hand-close-current.png` |
| 全场景动作/危险区/音画手感 | 等待独审 | 必须使用开发入口8883真实实战复看 |

全部证据文件位于 `work/animation-v11/`。可运行的检视页为 `http://127.0.0.1:8883/work/animation-v11/review.html`，页面明确标注“非完整实战流程”。

## 逐项动作矩阵

| 组别 | 实际剪辑/变化 | 当前证据 |
|---|---|---|
| 移动/停步/转向 | 原Run保留，足部Y修正；方向仍由物理/呈现确定 | 60Hz脚部数据；浏览器全剪辑录像；实战转向待独审 |
| 闪避/佯攻 | 原Dodge/Feint保留，不改变无敌与取消帧 | 全剪辑录像；实战衔接待独审 |
| J三连 | Attack1/2/3保留V09全身转动，补脚底修正及contacts | 足部对照、保真测试、录像 |
| 各重击/突刺/横扫 | Heavy/ChargedHeavy/GuardHeavy/Thrust/Sweep | 独立源接触元数据、侧视、录像 |
| 闪避派生/冲刺派生/破防处决 | DodgeAttack/DashAttack/DodgeCounter/StaggerPunish | 元数据与录像；实战手感待独审 |
| 防御/弹反/反击 | Guard/GuardMove/Parry/Riposte/GuardCounter | 循环测试与录像；F成功取消由主代理实战复查 |
| 四协议与连携 | RecordField/VeilField/ProofRewrite/RevokeVerdict/SkillFollowup | 四种不同剪辑，单次真实接触点，不虚构多段伤害 |
| Boss近战三招 | Slash/DoubleSlash/Lunge，全身转移 | 七招真实加载姿态时序对照 |
| Boss远程四招 | AuditCast/DeleteLine/SealArchive/DoubleInquiry | 七招真实加载姿态时序对照；双重审问双脉冲 |
| 受击/失衡/恢复/死亡 | 原身份剪辑保留，ORACLE Hit修正重心和穿地 | 全剪辑录像；实战转换待独审 |

## 已知验收边界

足部数据是单剪辑60Hz蒙皮采样，不证明过渡混合、地形斜面和XZ支撑脚完全锁定；已加入仅供普通跑/防守移动的平地双腿支撑修正，未实现斜面与复杂地形通用足部IK。多数动作仍为当前低骨数骨架上的原创关键姿态，不能声称动作捕捉品质。右手morph只作用于一只手，不提供独立手指控制。

追加审计事件可能超出原源剪辑接触数。此时前一/二次基础接触仍精确映射，追加事件由已有独立场域预警与FX承担，不能声称每次追加命中都新增了一次肢体挥击。

全剪辑录像用于检查连续真实播放与剪辑覆盖，不能代替完整通关、输入延迟评判或正式07:00演示录像。本专项不自行签署整体READY。

## ALPHA01全量发现的键帧有效性回归

首轮156项全量测试发现两项资产有效性失败。定位为ZERO Attack3 14条轨道的0.24s接触结点经Float32存储后重复，以及ChargeHeavy 1.2s、ORACLE Hit .55s的60Hz末帧与夹紧端点重复，共16个sampler。修正两个生成器，在最终Float32精度上归并整行采样再生成时间和值，不放宽validity测试。修正后资产2+adapter12+保真2+metadata1共17项通过，tsc通过。最初15项专项没有覆盖这条资产有效性检查，现已纳入验证范围。之前候选录像为视觉姿态参考；Float32去重后语义姿态不变，但不能以旧录像hash声称验证了新包。

## 世界速度与四向移动专项追加

新增`src/model-locomotion.ts`，由adapter读取呈现层已经设置的真实世界位移与朝向，无需view额外速度参数。普通跑按4m/s、防守移动按1.8m/s校步频；步相按实际路程推进，支撑踝点保持世界XZ，摆腿落点按实际速度预测，双段腿姿态求解。防守横移、后退及突发反向触及腿长时以可见抬脚补步代替拖脚。仅改变呈现，不影响碰撞或输入时序。停止后.12s退回源姿态，先恢复上帧临时骨骼修正再推进mixer，避免骨盆偏移累加。

新增8项测试覆盖四向连续转向/180度反向、4m/s及1.8m/s下支撑误差、停止后的骨盆还原。资产/保真/adapter/移动合计25项与tsc通过。GLB哈希仍为上表Float32修正版。

`locomotion-four-directions-realclock.webm`记录独立检视页四向跑/防守走与停步；`real-game-movement-keyboard.webm`及同名JSON为真实游戏主线从菜单开始、正常时钟、W/D/S/A与G键输入，无预置状态或manual/advance调用。游戏215次满权支撑采样中踝点XZ最大误差8.92e−12m，最后回idle；最初G前进遭Boss真实命中转为hit，未冒充四向全程无干扰。三次后续G侧移/后退样本均为guard-move且速度1.8。`real-game-guard-strafe.png`已实图检查。

以上数字测量的是支撑踝锚点与其世界目标的偏差，不是整个鞋底每顶点/脚尖旋转的零滑移证明。摆腿阶段目标过远时仍采用安全腿长夹紧；计数unreachableSamples包含摆腿和启动/停止混合，supportUnreachableSamples单列满权支撑不可达样本。最终商业展示手感和跑停转向仍交独立实机审核。

## 跑停转攻击的早期姿态回归

根代理代码检查发现原IK渐出期间会把非guard-move状态当跑步，覆盖J前.1s的上臂；已将摆臂严格限定实际run移动，攻击/受击/F/反击立即拥有源上身。普通攻击的腿与骨盆用.06s归还（60Hz第4帧.0667s），早于最早.08s正常攻击接触；零启动F、闪避和受击即时归还。普通停止仍.12s渐出。

实际资产逐帧检查又发现新动画track在IK恢复前激活，会把下沉骨盆保存为mixer原始混合值，产生先沉后跳11.6cm。现在setState激活新track前恢复临时姿态。源ZERO模型run→J的骨盆逐帧世界Y见`run-to-J-hip-transition.json`：首帧+3.89cm，后两帧+3.93/+4.03cm，第4帧+2.49cm，未出现单帧14cm弹起；.0667s无IK覆盖，J1接触.12s前完成。8项移动测试覆盖.05s上臂归还、F/反击、mixer绑定基线和骨盆还原。

`real-fast-reverse-and-actions.webm/json`使用真实菜单进入、正常时钟、8次W/S交替180ms，配合当前呈现转向平滑；跑动满权支撑不可达0，触发3次抬脚补步。该段J遭真实受击，故另录`real-run-to-J-isolated.webm/json`验证50ms真实Attack1、light1且无受击，截图`real-run-to-J.png`已观察。F的50ms样本为Parry且支撑修正inactive，见`real-guard-to-F.png`；这证明状态切换，不声称F成功或完整反击链已验收。

## 实际蒙皮鞋底与循环原始值验收

新增显式按需`ModelActor.sampleGrounding()`及DEV`__learningTest.grounding()`。bind低10.5%顶点成员初始化冻结；采样前更新world矩阵与skeleton，使用SkinnedMesh.getVertexPosition（包含morph和实际蒙皮）再乘matrixWorld。ZERO采7873个脚部顶点，ORACLE3928；输出世界最低Y、左右最低2%分位、低于−5mm/−2cm数量、非有限值数。默认update与diagnostics不逐顶点运行；本机30次显式双角色采样中位2.9ms、P95 4.3ms。

这项真实网格检查发现两项骨踝锚点测试没有发现的问题：

1. IK启动权重0.5时鞋底最低−5.44cm、最低2%分位−5.05cm，570顶点低于−2cm。修为先在世界空间混合源脚与目标脚，再对该目标完整解双腿，足朝向在世界空间混合，避免腿旋转slerp的非线性沉地。旧失败保留`startup-skin-ground-before.json`；修后预置启动姿态近景为`startup-skin-after.png`，明确不是实战。
2. 真实键盘流程中自然Hit最低−2.17cm、最低2%分位−1.76cm，352顶点低于−5mm/36低于−2cm。根代理将view整个人物倾斜改为Chest上身加性偏转，保留位移/Hit动画/音画反馈，缓存偏转在新clip绑定前还原。旧失败`real-skin-ground-keyboard.json`、`natural-hit-grounding.png`保留；修后真实自然受击12连续帧为`natural-hit-grounding-after.json/png/webm`，最低Y数值0、最低2%分位+4.98mm，低于−5mm和−2cm顶点均0，Chest仍有实际−.101rad反馈。

`runtime-ground-audit.js`可重跑实际runtime资产合成60Hz流程，984帧覆盖run/guard四向、反向、跑停、J/F/反击、闪避与Hit。`runtime-skin-ground-audit.json`报告这批最低−3.24mm、2%分位最低+2.56mm、低于−2cm顶点0；跑步双脚离地阶段最高支撑分位约7.95cm是跑步飞行阶段，guard四向持续最低分位保持约4–7mm。另一个不同起始相位的F过渡边缘样本仍有最低−6.83mm、2%分位−.76mm、19个低于−5mm的顶点，但0顶点低于−2cm，已保留`runtime-skin-phase-edge.json`，不能以984帧批次冒充全部相位完全无穿透。该毫米级瞬时边缘仍交独审判断可见性。

同一合成实际模型连续120轮Run→Attack→Dodge→Guard→Idle后，hips/Root原始位置漂移均0，所有transform与脚顶点NaN/Infinity计数0，逐轮数据在上述JSON。新增蒙皮回归测试验证morph+skin+world完整路径和部分IK权重下真实鞋底不再下沉。资产/保真/adapter/移动/蒙皮目前27项专项；总体质量仍不由作者自行签署READY。

## 结尾剪辑完整播放专项

ModelActor.info新增只读getter activeTime/activeDuration，直接读取当前AnimationAction实际源剪辑时间/原生时长；新clip重置到0，相同state不重置，结束按LoopOnce clamp。该时间是动画源时间，不冒充物理elapsed。新增测试验证Victory由.45s继续至.95s并最终clamp1.2s，Defeat切换清0并clamp1s，getter无setter。adapter现13项通过，tsc通过；专项总计28项。

实际runtime剪辑检视已观察ZERO Victory .45s/1.2s、ZERO Defeat终态1s、ORACLE Defeat终态1s，图像为`zero-Victory-0.45-ending.png`、`zero-Victory-1.2-ending.png`、`zero-Defeat-1-ending.png`、`oracle-Defeat-1-ending.png`。Victory抬刀后收回站立；Defeat为低头/前倾的站立失败姿态，不能声称死亡倒地动画。未见明显肢体、衣摆、刀穿身，不扩大重做角色或骨架。

`ending-clip-skin-audit.json`对3个结尾全程逐60Hz实际蒙皮采样：ZERO Victory最低Y数值0；ZERO Defeat最差−6.17e−6m（约.0062mm），最低2%分位始终+2.93mm；ORACLE Defeat数值0。低于−5mm/−2cm与非有限顶点均0。源GLB未改，哈希不变。

本证据为实际资产剪辑检视与合成播放器检查；真正通关后物理tick冻结而Victory/Defeat随独立呈现时钟完整播放的集成验收由根代理负责，不将上述检视冒充通关记录。

## alpha04正常时钟实际集成证据归档

以下两项来自冻结候选alpha04（`http://127.0.0.1:8888/`），使用独立Chrome CDP9361及独立profile，通过真实菜单和按钮操作、正常时钟完成。没有manual/advance/fixture，没有写入hp/result/tick，没有用手动播放器代替游戏流程。它们补充上文合成剪辑检查，不能混称为真人试玩或独立商业质量总验收。原始work报告已逐字节复制到design并核对SHA256一致，源码包即使排除work仍保留完整JSON和精选截图；未归档诊断视频或浏览器profile，未修改根代理的其他证据。

### 自然失败、完整Defeat与重开/暂停恢复

原始来源：`work/animation-v11/natural-failure-alpha04-take2/report.json`。随包完整报告：[NATURAL_FAILURE_V11_ALPHA04.json](NATURAL_FAILURE_V11_ALPHA04.json)。精选截图：[自然失败结尾](visuals/v11-alpha04-natural-defeat-ending.png)、[重开并恢复移动](visuals/v11-alpha04-natural-defeat-restarted.png)。

真实点击开始后完全不操作，Boss于25.4秒自然击败玩家，hp归0，进入summary；tick1524、物理elapsed25.4在结尾采样持续固定。首次结果轮询时Defeat源时间为.0591秒，随后实际呈现采样.0665→.4832→.9998→1秒并clamp。没有声称抓到恰好0秒的渲染帧，也不是人为结束状态的fixture。

4次按需实际蒙皮采样各检查ZERO7873脚部顶点，最低世界Y最差−6.17e−6米（约−.0062毫米），最低2%分位最低+2.96毫米；低于−5毫米/−2厘米顶点和非有限值均0。已观察结算图：站立低头姿态和鞋底仍可辨，低头幅度轻；这是失败站姿，不能称为死亡倒地。左侧失败文字与主按钮不遮住人物。

通过真实可见“重新挑战主线”按钮重开后，hp120、result为空、tick重置；W输入移动约.93米。暂停后tick24与位置不变，继续后D输入移动约1米、tick推进至40。Runtime错误0。首轮误用隐藏`#restart`的测试选择器失误只保留在原work目录，本归档报告是修正选择器后从菜单重新完整跑过的第二轮，不将脚本失误归为产品缺陷。

### 独立lesson模式150秒四阶段学习实验

原始来源：`work/animation-v11/lesson-alpha04/report.json`。随包完整报告：[LESSON150_V11_ALPHA04.json](LESSON150_V11_ALPHA04.json)。精选截图：[150秒实验结算](visuals/v11-alpha04-lesson150-summary.png)。这是与180秒动作主线不同的独立学习模式回归，不冒充主线通关。

实际菜单点击“学习实验150秒”后先读取托管关闭，再明确点击“托管训练”开关确认开启。完整正常时钟运行至tick9000、elapsed150秒自然结算，四阶段45/30/45/30秒均观察到，共570次只读采样。

| 阶段 | 累计Q更新 | 累计真实行为样本 |
|---|---|---|
| 单一经历训练45秒 | 0→15 | 0→119 |
| 冻结测试一30秒 | 15→15 | 119→119 |
| 多样经历训练45秒 | 15→30 | 119→202 |
| 冻结测试二30秒 | 30→30 | 202→202 |

每个冻结阶段各114次采样，Q表数值及visits完整签名、history与trainingCounts/stageTrainingCounts签名均恒定，frozen始终为true。最终policyUpdatesBefore/After分别15/15、30/30。两次测试的8个caseId、共享情境state与初始XZ位置顺序逐项相同，seed均6120707。最终行为样本为攻击184、闪避4、接近8、后退6，主动移动过滤未破坏该模式的多样训练。

前测命中2/8（25%），后测4/8（50%）。实际结算图已观察，显示2/8→4/8、30次真实Q更新及边界说明；结果仅代表本次同组固定陌生XZ情境中的相对距离/最近动作表示下的平移与旋转迁移，不能称为神经网络泛化或保证训练提升。

音频运行状态从combat到victory均为running，unlockFailure=null、dropped=0，最终13声部低于96上限；这是运行状态证据，不代替主观听感。Runtime错误0。本项只保留截图与JSON，没有新增诊断录像。两项结束后9361均正常关闭，未触碰根代理、独审或正式录制端口。
