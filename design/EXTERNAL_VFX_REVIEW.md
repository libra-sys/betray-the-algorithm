# Ultra Elements：只读效果结构调研
核验：2026-11-30；GitHub connector。目标：https://github.com/Humpalumps/ultra-elements 。没有改动游戏 src/dist，没有安装依赖、运行外部脚本或发布内容。

## 结论
适合挑选底层绘制结构重新包装；不建议整体引入其十元素法术系统或完整多通道渲染器。我们的玩法仍是录痕、断链、反证回写、终式；外部项目只提供可选图形参考或带许可的代码组件。

## 真实性、维护与依赖
- GitHub实时读取：public、main、未归档，仓库ID 1440265237。
- 当前提交搜索只返回 698b720c81d8f1f282bae53633d72413b5c4408d，时间2026-10-30T21:52:47Z，消息为39个实时法术的初始导入。这个结果不足以证明持续维护、生产稳定性或长期支持；未独立核验完整提交图、发布/tag、issue响应或CI。
- package.json版本0.1.0、private:true；虽有vfx/spells等exports，当前是源码演示实验室，不能据此称为已经发布的npm库。
- 依赖：three ^0.186.1、lil-gui ^0.21.0；开发依赖vite ^8.3.5。我们目前Three ^0.187.0，应复用现有Three并做shader兼容实测，避免两份Three。仅抽VFX不必引入lil-gui、Vite或法术控制系统。
- README声明WebGL2、39招，含本地预设编辑/质量档/确定帧拍摄/基准测试；实际包与源码均可读。
- references/ultra-elements是通过connector读取的精选文件快照，不是完整克隆，也不是可直接启动的依赖。RESEARCH_SNAPSHOT.json记录路径、blob SHA和来源。

## 优先可用项及原创适配
| 我们的能力 | 可用源码与关键位置 | 采用结构与改造 | 成本判断 |
|---|---|---|---|
| 录痕 | src/vfx/Sigils.js:20-37、86-116、269-332 | SDF线段/圆弧、fwidth抗锯齿、逐笔显现；把外部神秘符文/星芒换成原创证据格线/记录编号。外边界仍精确取实际r，内部符号裁入圆，低饱和、不增加光晕判定范围 | 低至中；抽离最少shader helper并接现有固定池，估计半天形成候选，另需视觉/低端机核验 |
| 断链 | src/vfx/Ribbons.js:354-416 的 AnalyticRibbons；void.js的Rift仅作运动节奏参考 | 解析条带用户pathGLSL控制：原有预测连线从中点断开，双端向外退，不做真正空间裂隙/引力/折射。target:'lines'能避开FX MRT路径，禁用外部flashing/shake | 中；1个batch、8条以内、16-24段起步，约半天至一天候选与兼容处理 |
| 反证回写 | src/vfx/Ribbons.js:144-255 TrailRibbons，或优先AnalyticRibbons；Sigils逐笔绘制 | 只参考时间顺序、轨迹粗细与证据回流：由反证点沿短曲线写回记忆井，末端显示原创驳回/授权字形。只消费真实proof/verdict事件，不直接读控制敌人血量的外部spell逻辑 | 中；历史带有float texture与双渲染分支，当前更建议解析带或继续现有BufferGeometry，避免引入状态纹理 |
| 终式 | Sigils的多段reveal、Ribbons解析路径；light.js:396-415、710以后仅取分层时序 | 先显示已取得的授权印记，再沿三道路径回收线段，最后一个收束框短促闭合；不用Judgment巨光柱、热浪、闪白、黑洞等遮挡人物的外观 | 中；复用前两组件后增量较小，不能直接复制822行Light spell |
| 暂不采用 | Shockwaves.js:83-138、FxTarget.js:107-151；Particles/流体/Volumes/Lens/GroundField | Shockwaves原件是带畸变的3D壳，依赖half-res三附件HDR MRT/WBOIT/depth/composite，不是普通Torus替换；流体/体积/引力均超出原创协议特效所需 | 高；整套渲染器迁移涉及多pass、shader预热、资源生命周期与色调映射，不适合当下稳定版直接切换 |

上述时间为代码阅读后的工作量估计，不是已完成的集成承诺。

## 完整演示本机验证（主负责人补充）

已另行完整克隆到`G:/ai创造者优秀/references/ultra-elements-app`，固定提交`698b720c81d8f1f282bae53633d72413b5c4408d`。审阅package脚本后执行`npm ci --ignore-scripts --no-audit --no-fund`与`npm run build`，均成功；开发演示运行于`http://127.0.0.1:8878/`。这与前述精选只读快照是两个目录。

Chrome实际显示场景、设置面板和实时施法，无JS异常；源码注册29个基础spell、39个可选entry/招式变体。截图visuals/ultra-elements-lab.png、记录ULTRA_LAB_BROWSER.json。该演示的视觉验证不等于本游戏已接入，也不是完整GPU基准测试。当前游戏继续使用自己的Three实例与原创协议规则，按需独立改写图形组件，避免移入全部十属性规则和全局渲染器。

## 真实技术边界
- Sigils使用单个InstancedBufferGeometry批量绘制，默认max=8，有acquire/release/update；本身走全分辨率加法线层，不强制依赖FxTarget。但直接import会带入common全局uniform、world texture、placeholder texture和共享lights；需切出最小依赖。
- AnalyticRibbons默认max=16、segments=64，target:'lines'使用普通ShaderMaterial；target:'fx'走RawShaderMaterial和WBOIT。我们应使用前者并降低段数、关饱和HDR燃烧。
- TrailRibbons默认64条×48点float纹理，且同时创建lines/fx mesh；不如解析路径轻便。
- 源码这几个类未提供完整dispose API；适配时必须补几何、材质、纹理、共享句柄归还，不能只scene.remove。
- 原件以dt/U.uTime驱动；我们必须由game.tick/60赋值，重开复位、暂停/命中停顿同步冻结，reduced固定线条并关闭闪烁/畸变，不引入外部CameraRig.hitstop或墙钟。
- README“create后零分配”不能对整套系统照单全收：common.js:465-472的池acquire会再次init()，lights的init创建新Vector3/Color/数组。单独的条带固定缓冲结构可借用，但完整零分配需再审计。
- 提议初始上限：8场、10事件；只添加1-2类批次绘制，不改变红色预警渲染优先级、碰撞、实际范围或伤害事件顺序。
- 截至本调研没有运行外部demo、没有编译/兼容或GPU实测，也没有把外部效果用于当前游戏。

## 性能证据
README作者自报：RTX3060 High 3.3MP（含场景/后处理整帧）大部分约2-3.34ms；Nord4 Low缩放0.6 worst约5.6-8.7ms；首次shader编译可能单帧216ms，桌面首次到首招约24秒。这是作者特定硬件/分辨率/取三次最好值的整实验室数据，不是我们游戏的增量成本，也未在本机复现。我们的模型、阴影和多场并发会改变实际预算，应以接入后实际渲染计数、帧时和暂停/重开内存为准。

## 授权边界
LICENSE明确为MIT，Copyright(c)2026 Humpalumps：允许使用、修改、再分发及商业使用，复制或实质性移植需保留版权与许可全文。THIRD_PARTY_NOTICES列three.js、lil-gui、Ultra Water、Evan Wallace WebGL Water、Dave Hoskins Hash without Sine、Inigo Quilez等，项目声明所适配代码均MIT。
- 只阅读实现思路并原创重写，与直接纳入源码应分别记录。
- 如移植Sigils/Ribbons或common片段，将其归入third-party目录，保留源提交、变更说明、LICENSE与相关THIRD_PARTY_NOTICES；打包到离线HTML也保留可查的许可信息。
- 不因移植一小段VFX就声称39法术/渲染器为我们原创；原创叙事、玩法、符号、美术风格与使用许可是两件事。
- 本次核实的是仓库提供的MIT及上游声明，未对每个第三方网站当前条款做独立追溯；不要扩大到对全部外部素材或赛事规则的保证。

## 参考快照
- https://github.com/Humpalumps/ultra-elements/tree/698b720c81d8f1f282bae53633d72413b5c4408d
- 本目录README.md、LICENSE、THIRD_PARTY_NOTICES.md、package.json与src/vfx、src/spells精选文件。


## 与完整演示验证的分工
本报告作者只通过 GitHub connector 读取并保存了精选源码快照 G:/ai创造者优秀/references/ultra-elements；不是完整安装，也不是已接入游戏。root另行验证 G:/ai创造者优秀/references/ultra-elements-app 的完整克隆、npm依赖、构建及浏览器演示。其结果以root独立实测记录为准，本报告不预先判定通过，也不改动该app目录。
