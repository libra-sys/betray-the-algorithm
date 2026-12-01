# v1.1 商业体验独立审查

## 当前交付审核状态

软件alpha11：READY_FOR_RECORDING，完整真实主线和定向回归证据如下。07:12:40后正式录制的take04原片已独立接受为交付影片，详情见 `V11_FINAL_MEDIA_REVIEW.md`（实际11张关键图、额外连续动作/出口帧、时间戳、波形与独立音频统计）。最终HTML/ZIP尚待实际包内条目、哈希与解包启动核验；媒体接受不等于08:00总目标已完成。下文各alpha历史结论与“尚未录制”均按其当时阶段保留，不覆盖本节最新状态。

## alpha11最终录制候选：READY_FOR_RECORDING（原录制前检查）

独立核对 `work/v11/alpha11/dist/背叛算法.html` SHA256 **`4B8C4381DF925758419A5838647891E2315A968202FEBC9B03C73195383FBDB9`**，冻结DEV8896。新增resize/home/start真实复现闭环通过，消息与阅读范围正确；当前没有开放的已复现阻断P1/P2，可作为最终录制候选。此处READY仅表示候选质量满足开始正式录制，不表示07:00前已录制、视频已经交付、08:00持续目标已完成或用户最终接受。审核者未录任何视频。

### 独立同session尺寸、重开和学习反馈往返

`V11_ALPHA11_RESIZE.json`passed=true/errors=[]。从fresh390×667开始，真实公用鼠标/键盘、同一浏览器667→844→667，每轮执行返回入口→开始、真实G到第二套多击中间可见短提示、学习反馈→Esc回战斗、再次返回入口重开。共三轮play CSS与buffer始终390×667/390×844/390×667，aspect依次.5847076/.4620853/.5847076；实际G时FOV约63.518/51.845/63.499，portraitFraming均active、limited=false、yaw全.32。

学习反馈中的真实小画布CSS347×195.1875、buffer347×195、aspect1.779/FOV45/framing=null符合该阅读布局；退出后每轮都恢复全屏portrait比例，没有把阅读布局合法16:9误当回归，也没有让它遗留到战斗。`visuals/alpha11-resize-{0-667,1-844,2-667}-{guard,review,returned}.png`中相关实图直接查看。最坏667细长大人物/整头被卡遮挡异常消失；仅发顶/光环轻贴上任务卡边，按轻微视觉残余保留，不宣称全HUD/所有肢体绝不相交。

### 消息范围与真实冷包

同一新局真实P拒绝复测两portrait全文240px上卡、原任务卡暂隐、自然消息结束恢复，controls相交为空；1366×768仍680px底部全文、原任务卡持续可见。三者client/scroll相同，无隐藏截字，`V11_ALPHA11_RESIZE.json.messages`及`visuals/alpha11-*-long.png`。实际G短「格挡−2·J/H反击」三轮都可见、位两控制间隙；10的真实J/可达读窗/自然summary证据按未变CSS/逻辑复用。

另实际发行file冷开390×667→Esc暂停→返回入口→重新开始：两次CSS/buffer均390×667、DEV接口不存在、计时前进；真实J显示「J连段第1击·4」。`V11_ALPHA11_COLD.json`passed=true/errors=[]、`visuals/alpha11-file-reopen-j-667.png`。不是只在DEV或数学夹具上通过。

### 复用与接受边界

独立diff确认11仅view.resize零尺寸保留有效值与main.setFocusMode的microtask时序；camera-framing、CSS、engine、audio逐SHA与10一致，GLB未变。08独立七类自然预警/冰封实际执行、08产品整局/限幅实图、10消息/可达阅读/自然summary等证据按对应未变部分复用，不重新冒领178项作者检查或全局实机性能。没有真人持续手感、扬声器主观听辨、真实手机硬件、逐渲染帧每个顶点/全部自由镜头路径的完整接受声明；本轮没有为追求“完美”虚构未观察到的问题。

## alpha10冻结候选：消息/阅读复审通过；后续新发现resize P2待alpha11

独立核对 `work/v11/alpha10/dist/背叛算法.html` SHA256 **`B0C249CC473CA9E296FA5A0BEF72EF442CF7A282E37885EBC0E22348138D4554`**，冻结DEV8895。diff确认仅将09新增长消息/隐藏原任务卡规则包进portrait media；相机、动作、物理、音频及GLB沿用08/09相同组件证据与178项作者检查。消息遮字P2与横屏范围误改已清除，可进入正式录制；正式视频尚未由本审核者录制、08:00总目标尚未完成，不冒称用户最终接受。

### PC底部全文与两竖屏长/短消息

独立真实1366×768按P：长拒绝回到x343/y647.4/w680/h35.6底部全文，原任务卡持续visible，不受portrait新规则影响，触控不相交。390×844与390×667按P：长拒绝在x10/y200/w240/h46.78全文，暂隐旧任务卡；自然消息结束后tick294/292旧卡恢复，控件中心可点、无压字。`V11_ALPHA10_MESSAGES.json`及`visuals/alpha10-*-long-reject.png`、`objective-restored.png`均直接查看相关正例。

10两竖屏真实J impact hit4后，短「J连段第1击·4」已可见：844框x108/y681.7/w218/h28.3，667框x105/y515.7/w120/h28.3，client/scroll26，与触控无矩形相交。09第二套自然多击tick297真实G格挡2伤短「格挡−2·J/H反击」四张可见正例沿用：10 portrait短消息声明未变，且此次仅scope长消息。未将10首套G被协议reject覆盖的采样假称short guard已显示；`V11_ALPHA09_SHORT_MESSAGES.json`对应正例边界不变。

**视觉残余：** 667既有任务卡仍可能遮住靠近Boss头部（09真实G图可见），10初始J图也可见部分Boss头处在卡边。新消息不遮控制/正文不代表全HUD不挡人物。根正在核对实际相机aspect/FOV与短高布局，此项暂按既有布局残余保留，不掩盖为「全部画面无遮挡」，也不将新toast修复反向撤回为未修。

后续根已找到该最坏整头遮挡的实际新原因，须修正上述初步归因：`SHORT_PORTRAIT_CAMERA_V11_ALPHA10.json`实测fresh667的canvas/buffer390×667、aspect≈.5847、FOV≈63.52、portraitFraming正常；同session高度切换并home/start后，CSS仍390×667但buffer1200×675、aspect1.777/FOV45、portraitFraming=null。零尺寸瞬间resize回退默认1200×675、CSS尺寸未变化使ResizeObserver未再通知，破坏取景。最坏帧不是仅HUD残余，新增resize P2待alpha11，10不作为最终录制批准；原消息/阅读自然测试证据仍有效，不因找到新边界删除历史结果。

### 两高度实际可达阅读与自然summary

`V11_ALPHA10_READERS_SUMMARY.json`passed=true/errors=[]。每个鼠标目标先检查elementFromPoint可达，避免09旧脚本穿过设置浮层点详情造成假失败。390×844/667实际详情→设置→Esc只关设置、详情继续暂停；再Esc关详情才恢复。手动暂停→设置关闭仍保留暂停；学习反馈→Esc、重开正确。暂停样本音频suspended、恢复running，未遗留输入或阅读归属错误。

同一脚本新开主线不输入，正常时钟25.4游戏秒自然护盾耗尽失败；两高度summary正文/重试/返回完整、按钮中心可点、无横向溢出。直接图 `visuals/alpha10-390x{667,844}-{learning-review,natural-summary}.png`；未fixture或快速推进。没有把自然idle失败写成真人主线验收，也没有替代已有真实通关证据。

## alpha09冻结候选：竖屏新提示通过，横屏CSS范围误改待alpha10

独立核对 `work/v11/alpha09/dist/背叛算法.html` SHA256 **`3FB4B040235D8EAD996419F7C1E556B8AE32B7682E5DF2D5713503CAA7D94AE7`**，冻结DEV8894；相机、framing、engine、main、audio逐SHA与08一致，沿用08自然长局和七类证据，不盲重跑178项。09还不能作最终READY，因为长消息/隐任务卡规则未包portrait media，实际1366也被改为上卡240px，根已明确不接受该横屏变更并安排alpha10修scope。

### 两种竖屏长拒绝与原任务卡恢复

390×844、390×667真实按P，完整「没有反证凭证…让整套反制落空」进入x10/y200/w240/h46.78任务卡槽，旧任务卡visibility hidden，scrollHeight/clientHeight均45，未裁字/与触控相交。随后自然预测不足反馈结束时，tick293/294实际impact hidden、原任务卡visibility visible。真实按钮中心均可点。`V11_ALPHA09_MESSAGES.json`及`visuals/alpha09-{390x844,390x667}-{long-reject,objective-restored}.png`。未用fixture或直接改消息。

### 实际J命中与格挡短消息正例

首份J日志有hit4但有时采在100ms UI刷新前仍hidden，不算呈现通过；首份G单击同刻被协议reject覆盖，也不算short guard通过。随后单实例专门等待真正可见的短消息：两高度真实J hit4显示「J连段第1击·4」；持续真实G到第二套自然多击首击tick297承受2点chip，显示「格挡−2·J/H反击」。`V11_ALPHA09_SHORT_MESSAGES.json`，四张`visuals/alpha09-{390x844,390x667}-painted-{j,guard}.png`均直接查看。844短框x108/y681.7/w218/h28.3；667短框x105/y515.7/w120/h28.3；全部触控相交为空、client/scroll26，无压边遮字，主体/主危险区清楚。

保留实际图的边界：667自然G中既有上方任务卡会遮住靠近Boss的头部；这不是新短消息框遮挡，不能从「新短消息没挡头胸」扩大成全部HUD无身体遮挡。已作为短高布局视觉残余通知根。

### 阅读暂停实际可达性

`V11_ALPHA09_READERS.json`原1366脚本直接套667后passed=false：详情→设置浮层后，脚本仍点击被浮层挡住的详情summary坐标，实际没有关详情；后一次Esc只关设置、详情继续暂停，属于正确归属而非产品暂停故障。不冒称这一不可达点击通过，也不误报P1。原raw保留；可达的Esc逐层关闭、手动暂停→设置关闭保留暂停、学习面板→Esc、重开均正确，audioMismatch=[]/errors=[]。下一CSS范围候选用窄屏真正可达顺序复核。09尚未单独复跑自然summary，08同代码summary与新规则不匹配summary状态的源码边界保留，不写成09已实测。

## alpha08冻结候选：NOT_READY（相机复审通过；竖屏触控/提示叠层P2开放）

独立核对 `work/v11/alpha08/dist/背叛算法.html` SHA256 **`7C3143F5AD27E22E3F118197A7CFF92F99E8D4B0B573964626549FFA233A3C3F`**，冻结DEV8893。body-envelope/FOV求解只作为候选几何依据；本轮已有自然真实输入和直接看图，不靠数学自动放行。主代理正修提示叠层，后续alpha09若相机模块SHA相同可合理复用本候选相机证据；08不能当作提示UI已通过。未录视频、未结束08:00目标。

独立390×667实际W+G，默认两人入框，FOV约67.1度；前进后约60.1、下一敌击约56.2度，三帧limited=false/yaw=.32，危险扇区可见、真实格挡后117HP。首份证据 `V11_ALPHA08_INDEPENDENT_PORTRAIT.json`及`visuals/alpha08-independent-portrait-*.png`实际viewport为390×667，原scope文字误写390×844；已用明确命名脚本复跑纠正为 `V11_ALPHA08_INDEPENDENT_SHORT_PORTRAIT.json`、`visuals/alpha08-independent-short-portrait-*.png`，不隐藏原采样来源。

**新P2：** 首份tick154自然「反证暂未成立：预测不足」提示条出现时，条带与下移后的左右触控都在约y497–545，方向键/右动作键覆盖句子两端及部分中部。直接图 `visuals/alpha08-independent-portrait-warning-guard.png`（390×667首份）；不是fixture注入。新控制位置改善身体遮挡，却需要同步安排提示独立行，不能因相机数学通过就宣称UI整体通过。主代理已收到复现，待冷包多视口进一步核对。

### 独立自然七类预警与冰封实际执行

独立390×844正常时钟真实F/K防守117.184墙秒、43套计划、555份采样、HP120、errors=[]。七类lane-dash/double-slash/close-slash/red-wave/locked-landing/frost-seal/shock-seal均自然生成，不改seed、计划、位置或状态，无manual/advance。每类首次预警有实际截图 `visuals/alpha08-natural-warning-*.png`，均已直接查看：角色在框、新触控在身体下方，危险圆/双点/扇/线可辨。第31套frost-seal有1.2秒真实预警，tick5046被F振刀防住、生成实际场域；`alpha08-natural-warning-frost-seal.png`及`alpha08-natural-frost-impact.png`清楚显示双方身体与危险圆，清除旧frost右按钮盖上身的具体子项。

`V11_ALPHA08_NATURAL_DEFENSE.json`中555采样yaw全.32，actual FOV约45.01–66.05，limited/behind均0。shock-seal第43套首次预警生成后满足脚本结束条件，因此该第七类只主张真实自然计划/预警已观察，未声称独立完整执行其双击。此前六类在自然局中已执行。精准自动防守120HP不是人类反应/难度验收，也不是完整主线。最初审计启动曾因两个审计浏览器实例冲突超时，已丢弃该不完整局；这里仅引用随后单实例完整自然局，不把审计故障报为游戏缺陷。

同一自然冰封图再次看到长toast与左右底控叠层，证实P2也影响390×844；独立file的P拒绝与自然预测不足图同样有遮字。`V11_ALPHA08_FILE_HUD.json`中最终390项为390×844（脚本按width存储，前一个390×667项被后者覆盖，不能误称JSON同时保留两高度）；390×667的直接证据保留在前述独立short-portrait与首份自然提示截图。844×390实际file拒绝全文/学习详情冻结恢复无Runtime错误，未发现横屏新增问题。

### 扩展主线与限幅的直接图像判断

产品代理 `REAL_PORTRAIT_CAMPAIGN_V11_ALPHA08.json`实际主线win、95.3游戏秒、60HP、三权、Boss0、z=-12.0109。1743次实际轮询投影审计，六次limited、behind0、近距身体中心出框0；这是轮询，不是每个渲染帧，不是本审核者执行整局。本审核直接查看 `visuals/v11-alpha08-portrait-real-{gap-at-least-3m2,gap-at-least-4m,warning-close-slash,framing-limited,through-gate}.png`：3.313m总距双人完整，4.203m主要沿深度互遮而非侧框裁切，近斩身体清楚且控制组位于下方，真实出口跟随完整。实际最大相机横向分离约3.319m、未覆盖严格4m横向距，不捏造4m侧向验收。

六次limited在独立字段`framingLimitedSamples`，不能因较稀疏的185份observations没刚好采到就写limited0。首次limited图tick2111双方身体与主危险区可辨，actualFOV=78；最高requiredFOV90.626出现在tick2119，是超中央安全带y=.34预算，不等于超整个viewport。用存档真实FOV与包络复算，该峰值包络NDC最大abs y≈.4245、x≈.3273，仍位于整个画框[-1,1]内。这项计算只是解释已看真实图/限幅含义，不冒充峰值每个肢体逐帧视觉复验；主线仍有长toast叠层，所以相机改善不豁免08整体NOT_READY。

## alpha07冻结候选：READY_FOR_RECORDING（已知竖屏复现通过；非逐帧/全类型无遮挡声明）

独立核对 `work/v11/alpha07/dist/背叛算法.html` SHA256 **`B5D9F46F7B7A89EB176A25505BB0D3BEB21D4F012ADEAC9112B2C9AE98377EEF`**，冻结DEV8892。diff仅portrait跟随偏置.18→.45/cap1.4、3D DPR上限2→1.5、竖屏菜单底padding43→72。先做独立冷包/初始实际输入，再直接审新完整对局关键图，没有仅凭公式接受。正式视频与08:00总目标尚未完成，本审核没有录视频。

已独立通过：file三视口1366×768/844×390/390×844菜单与实际鼠标开场，无横向溢出，主要按钮中心可点、正式人物在场、无DEV hook/errors。390学习按钮bottom769、特效条top792，23px间隔，原6px叠边P3清除。`V11_ALPHA07_FILE_START.json`、`visuals/alpha07-file-menu-390.png`。初始实际W+G及下一warning两人完整，`V11_ALPHA07_INDEPENDENT_PORTRAIT.json`，但不扩大为全局对手无遮挡。

独立DPR2、1920×1080浏览器实际开局：WebGL buffer2880×1620，CSS1920×1080，双方model、drawCalls99、errors=[]，`V11_ALPHA07_DPR_BUFFER.json`。只验证缓冲cap，不冒称独立复现帧率提升。根前后性能采样并行负载未控，不作为严格基准或真机验收。

### 新竖屏整局证据的独立看图结论

产品代理 `REAL_PORTRAIT_CAMPAIGN_V11_ALPHA07.json`：184观察cameraYaw唯一值.32，正常实际输入自然win、95.55游戏秒、28HP、3权、Boss0、z=-12.0283、errors=[]。相较alpha06的79HP明显更低，保留该局差异，不能据精准自动按键胜利计算真人难度；不是本审核者执行的整局。

本审核直接看新近斩、双斩、落点、20/40/60/80秒、通过出口、最终结算等图。`visuals/v11-alpha07-portrait-real-warning-close-slash.png`中Boss头胸已离左dpad主体，仅外缘轻微叠；`combat-040s.png`原活Boss整身出框的对应阶段现在双人完整；`combat-060s.png`中右侧Boss仍在按钮左方，20秒回收/近身也未离屏。80秒双方自然互遮但都在画框，不将人物自身遮挡误判为相机裁切。`through-gate.png`中ZERO、门道、地面亮线清楚，`actual-ending.png`正文和重试/返回按钮完整。已知全出框P2与近斩遮头子项通过，未发现新的阻断问题。

**覆盖边界：** 新局未自然出现frost-seal/red-wave，不能声称旧frost右按钮子项已经同条件复验，也不能声称所有类型/每帧均无遮挡。已有右侧近身60秒等图显示偏置改善；旧alpha06 frost图不能直接当alpha07仍失败证据。若后续自然frost画面出现仍须直接复查，本结论为可进入正式录制的候选质量，不是全相机路径穷尽验收。

后续扩大自然边界后，产品代理又取得 `visuals/v11-alpha07-portrait-edgeprobe-real-edge-crop.png`：约24.07秒、双方横向距3.265m，Boss大半出左框、ZERO靠右与动作键叠。此为实际画面新P2，不能沿用前述已知短路径/40秒通过宣称alpha07所有侧向间距都解决。根因此另冻alpha08包围取景候选；此前READY是当时覆盖范围的历史结论，最终录制候选须以后续审查为准。

根提供冻结8892四项loading/failure/reload补证 `STARTUP_GATE_V11_{FAILURE_ALPHA07_PORTRAIT2,LOADING_ALPHA07_PORTRAIT,FAILURE_ALPHA07_LANDSCAPE,LOADING_ALPHA07_LANDSCAPE}.json`均passed/errors=[]，本审核实际读取并直接查看390与844失败态图：失败说明、重载和学习入口完整，390失败学习按钮bottom772与底栏top792相隔20px。明确这是根执行、本审核看图核证，不冒充第二次独立请求拦截。入口逻辑未变，沿用alpha06独立延迟/单失败闭环证据。

## alpha06冻结候选当前结论：READY_FOR_RECORDING（定向通过；新增整局竖屏P2待改）

独立核对 `work/v11/alpha06/dist/背叛算法.html` SHA256 **`F61D59D0CA2B6C2C904450730ED72B100DB5F9E23286738A5D59426E64E5055B`**，冻结DEV8890。元数据1.1.0不代表已经发布。新增模型入口、授权文案、默认竖屏/近墙构图定向复审通过；无新增阻断P1。本文保留轻微视觉残余，没有将“全部画面完美”作为通过含义。本审核未录任何视频，未结束用户08:00目标。

### 模型加载、单角色失败与实际重载闭环

独立原生Fetch只拦实际GLB XHR，放行`?import&url`模块Script。1366×768及390×844分别运行：两模型延迟时菜单tick0，主线/学习入口disabled；真实鼠标点击两入口均不能进入play，明确说明正在载入正式角色。放行后双方model、按钮开放，可以开局。另仅使ZERO GLB失败、允许ORACLE正常：明确写ZERO失败，开始入口锁定，重载按钮可见；真实点击「重新加载并重试」重新请求、双方model，仍在菜单等待用户开始，随后真实点击进入play。`V11_ALPHA06_INDEPENDENT_STARTUP.json`、`V11_ALPHA06_INDEPENDENT_STARTUP_NARROW.json`均passed=true/errors=[]，图 `visuals/alpha06-independent-startup-{delay,failure}.png`及`alpha06-independent-startup-narrow-{delay,failure}.png`。这是慢/失败加载诊断，不是正常离线启动耗时或实际网络质量验收。窄屏重载检查待模型与入口UI同时就绪才判定，未把UI刷新前一份短暂disabled采样误判为无法开局。

显式proxy开发例外的源码标签可追溯，本轮未启动proxy构建；冷发行包正常入口确实等待正式模型且没有DEV接口。未将开发代理当正式人物验收。

### 默认竖屏前进、防守与预警

冻结8890，390×844正常实际W+G约430ms，yaw=.32/pitch=.24、用户distance设置仍4.8，未orbit/zoom/写位置。两人全部入框，前进后与下一领向裁断warning阶段仍可看见Boss出手与地面扇区，人物高度约200px，未为完整构图缩成不可辨小点。`V11_ALPHA06_INDEPENDENT_PORTRAIT.json`、`visuals/alpha06-independent-portrait-{default,forward-guard,warning-guard}.png`。原P2半身离屏清除；右侧触控仍覆盖Boss一部分外套边缘，但头、胸、攻击手和足部可辨，属于现布局的轻微残余，不混称完全无遮挡。桌面模拟不代表手机硬件验收。

扩展整局后须收窄上述结论：它只清除了初始向前+G的原复现，并非全局双人安全区已通过。产品代理`REAL_PORTRAIT_CAMPAIGN_V11_ALPHA06.json`实际正常时钟完整通关93.6游戏秒、79HP，181份观察的cameraYaw唯一值为.32，**不支持继承练习orbit .77导致的自由视角解释**。本审核直接看`visuals/v11-alpha06-portrait-real-warning-close-slash.png`中Boss头胸被左dpad覆盖、`warning-frost-seal.png`中右控件盖外套，以及`combat-040s.png`中活Boss2372HP回收期全部出框。该局由产品代理执行，不冒领为本审核者整局实测。

因此继续保留默认portrait对手构图P2；预警文字/地面仍可读、040s不是接触帧，不夸大成不可防偷袭P1，也不以整局通关豁免画面。支持仅portrait增加朝Boss偏置的候选实验（如.18→.45、cap1.4m不变，不抢yaw/input），但公式不等于视觉修复；大距闪避后的cap1.4m可能仍不足，应以同策略close-slash/frost/约40s回收帧及左右触控安全区复审，必要时适度扩大双人取景距离。当前尚未实现/验收该后续调整。

### 默认近墙双人构图

冻结8890实际S/D到同一x9.7/z7.0367，默认yaw=.32，无手动转镜头。后续Boss靠近、warning与strike均两人身体入框，地面双击扇区和顶部倒计时可读；`V11_ALPHA06_INDEPENDENT_CORNER.json`、`visuals/alpha06-independent-corner-{2,3,4}.png`。原大半Boss出框已修复；Boss头部/光环仍会经过左上摘要区域，记为P3视觉残余，不能写成HUD完全不遮挡。站着不防的16掉血未被当作镜头导致不可防。此次未复做主动orbit/zoom或完整出口，根另负责完整竖屏主线/离场；未冒称独立覆盖全部相机路径。

### 真实首层授权后的当前数字

正常连续时钟实际键盘U/J/K/P等，仅读取快照以自动选按键，无manual/advance/状态写入。tick24 record→147 proof→226 verdict额外65伤，自然取得第一授权。立即下一UI绘制与实际打开学习面板后，`game.message`及`#combat-state`一致显示「当前权限1/3」「下一锁芯门槛≤2800」，不再保留0/3、≤4200。`V11_ALPHA06_VERDICT_REAL.json`、`visuals/alpha06-independent-first-verdict-review.png`。约4.23秒的精准自动按键不是真人反应/难度测试，也不是完整通关；未因本项短局缩小原完整主线要求。

### 冷HTML菜单与正常开场

1366×768、844×390、390×844实际file冷载入，正式模型就绪、入口开放、无DEV hook；主要按钮中心均实际可命中、无横向溢出，真实鼠标进入主线后计时前进且正式模型在场，errors=[]。`V11_ALPHA06_FILE_START.json`和`visuals/alpha06-file-{menu,start}-{1366,844,390}.png`。390菜单学习按钮底边与底部特效条约6px叠边，中心/文本可点可读，记P3排版残余；慢加载与失败说明在窄屏另图仍完整，重载按钮未被遮住。

独立diff核对：engine仅增加verdict后的message，未改伤害/授权判定；view仅portrait距离与closeFraming构图；旧防反、骨骼、投影、音频生命周期证据按未变更部分沿用。175项与build为根提供的作者验证，本审核不重复冒领。

## alpha05冻结候选当前结论：READY_FOR_RECORDING（08:00总目标仍进行中）

独立核对冷包 `work/v11/alpha05/dist/背叛算法.html` SHA256 **`0F16728C994464B1E6B6CD410861C3A484EBE5B6EA30F3DBA302FE4ACA462173`**，冻结DEV8889。alpha04最后的后台音频P1已独立实测清除，当前没有未解决的直接P1。候选可进入07:00后的正式无配音Demo录制与后续验收；本结论不表示08:00持续打磨目标、正式视频或真人接受已经完成。本审核没有录制诊断或最终视频。

### 可信后台隐藏与恢复

独立浏览器关闭focus emulation后实际激活另一target，原页收到`isTrusted=true`的`visibilitychange hidden`。此前真实按H，tick18且held包含H；隐藏后held清空、game paused=true、AudioContext=suspended/audio.paused=true，等待400ms tick仍18；切回收到可信visible仍保持暂停，点击继续后tick32、音频running，旧H不粘住、charging=false。`V11_ALPHA05_INDEPENDENT_LIFECYCLE.json`。清除后台RAF停止导致音频继续运行的问题。此项是浏览器生命周期，不冒称OS AltTab/物理键盘验收。

同一独立过程调用原生`WEBGL_lose_context`，可信lost/restored事件均发生：lost tick34冻结、held清空、音频suspended；恢复仍暂停，用户继续并真实J后tick59、drawCalls101、音频running，Runtime错误为空。图 `visuals/alpha05-independent-context-restored.png`。这属于浏览器GPU上下文诊断，不是物理GPU故障测试。

### 阅读暂停归属与同步音频

冻结8889实际鼠标/键盘覆盖详情→Esc、详情/设置嵌套分别先关任一、手动暂停→设置→关闭、详情→学习反馈→Esc、暂停后重开。最后一个阅读者关闭才恢复；手动暂停不会被设置关闭偷恢复。全部采样音频与game paused一致，`audioMismatch=[]`，错误为空，`V11_ALPHA05_READERS.json.passed=true`。设置或手动暂停后详情summary实际不可见，未伪造从隐藏入口可达的反向嵌套。

### 冷包开始、返回、重开和自然结算

实际file冷启动，用只观察AudioContext构造结果的审计支路读原生state，未写游戏状态。真实鼠标开始→running；Esc→suspended；返回入口→running；再次开始→running；暂停后重开→running；约25.4秒自然承伤失败后结算→running，单一AudioContext，DEV接口不存在，Runtime错误为空。`V11_ALPHA05_FILE_AUDIO_FLOW.json.passed=true`、`visuals/alpha05-file-defeat.png`。该项验证同步setPaused新增调用没有把后续流程永远静音或错误挂起；不表示主观听感验收。

独立比较alpha04/alpha05：战斗引擎、3D视图、战斗特效、模型适配、足地修正、行走模块逐一SHA一致；main差异为直接同步音频暂停/恢复，各路径已上测。本轮沿用alpha04未变更的防反/普通投影、三权UI、骨骼脚地和三视口证据，没有不必要地重跑全部战斗。根的175检查与短时原生GPU性能为补充作者证据，未冒称本审核者执行。真人持续游玩、扬声器听感、真实手机硬件仍无独立接受声明。

### 后续专项：P2默认近墙构图偏向ZERO，值得修但不撤销本候选录制准备结论

根的`visuals/v11-alpha05-wall-camera-corner.png`直接显示：正常WASD到x9.7/z7.0367、默认yaw=.32，ORACLE大半切出左框；这属于自动近墙构图的战斗可读性问题，不能以ZERO完整或无Runtime错误豁免。主动右拖/滚轮后的离屏则属另一个自由视角边界，不能混作自动镜头失败。

独立新开冻结8889，全程仅实际S/D、不orbit/zoom、不改位置，复到同一墙角；`V11_ALPHA05_INDEPENDENT_CORNER.json`与`visuals/alpha05-independent-corner-{1,2,3,4,5}.png`。后续Boss靠近后多数身体回到左侧，但头胸在左上HUD下，构图仍偏；下一double-slash预警时扇形地面范围、顶部两击倒计时可读。tick465/495各受8伤是本检查主动静止不防守的自然结果，不把它归因为不可见偷袭，故目前定P2而非P1。

冻结源码近墙clamp后水平相机距离缩小，`cameraLook.lerp(player)`显著削弱原朝Boss偏置，解释了构图偏移；该实例并非必然完全lerp至player，不能过度概括。建议只在自动近墙修正保留适度双人构图/目标偏置，保护ZERO轮廓与危险范围，并保持主动自由视角意图。此建议未修改实现；修后需复同墙角、默认场中、主动orbit/zoom和出口走廊，避免为边角构图破坏离场镜头。

### 后续专项：P2竖屏默认近战明显裁切ORACLE，需aspect构图修复

这是alpha05 READY初审后新增的覆盖边界，原READY不能当作本项已接受。UI代理图 `visuals/V11_multitouch_390x844-{default,move-guard-repro}.png`显示默认起点ORACLE已贴右框，实际向前+G后半身出右框。独立冻结8889复现：390×844，真实W+G约430ms，未orbit/zoom，yaw=.32/pitch=.24/distance4.8；player≈(-.245,1.260)、Boss≈(.767,.144)时ORACLE大部分身体被右框裁切。下一warning tick142仍明显离屏，肢体贴近右侧触控按钮；这不在墙，近墙修复不能覆盖。证据 `V11_ALPHA05_INDEPENDENT_PORTRAIT.json`、`visuals/alpha05-independent-portrait-{default,forward-guard,warning-guard}.png`。

预警文字与地面扇区仍可见、HP120，因此当前定较高优先的P2，未证明不可防而夸大P1。默认45度垂直FOV在.462宽高比下水平FOV仅约21.7度，沿用4.8相机距不足容纳默认双人近战。建议窄aspect适度拉远并留双人与触控安全区，不改玩家yaw、输入或碰撞；需在下一冻结候选直接复图确认，而非只核缩放公式。桌面竖屏模拟不冒称手机硬件验收。

## alpha04冻结候选当前结论：NOT_READY（后台音频待alpha05修复）

独立核对包 `work/v11/alpha04/dist/背叛算法.html` SHA256 **`CE593ECAC6D34D5DAEB17B3354DD960D63A0A66C5BA99B764F3EC14098ED5790`**，冻结DEV8888。此前两个直接呈现P1已独立清除；本候选仍因根代理可信浏览器隐藏事件实测发现的后台音频未同步暂停而保留NOT_READY，详见根证据 `LIFECYCLE_V11_ALPHA04.json`。该项不是本审核者独立复现，也不是OS AltTab验收；根已安排下一候选修复。本轮没有录制最终Demo，不提前结束08:00持续打磨目标。

### G防反与真实受击阴性对照

正常连续时钟、真实键盘G→J：tick147真实格挡、承受3点chip，148反击开始，155实际17伤时模型`GuardCounter`；G→H在150开始，165实际28伤时模型`GuardHeavy`。未挡阴性tick148掉至108HP、hurtStun=.183，仍正确`Hit`。`V11_ALPHA04_CONTACT_GROUND.json`与`visuals/alpha04-contact-{GJ,GH}.png`、`alpha04-unguarded-hit.png`。反击接触时足部below5mm/below2cm/nonfinite均0。清除P1-呈现-05，未以消除所有Hit来掩盖。

### 普通J投影近战与空挥

实际WASD摆距、J出招，真实发生接触后才用诊断时钟冻结当前画面，未注入血量、位置、动作或结果。实际中心距2.001m命中4伤，约2.126/2.189m的接触/活动期也命中；刀尖到范围外延可见细青色协议投影，Boss轮廓仍清楚，图 `visuals/alpha04-melee-side-2.png`、`alpha04-melee-peak-0.13.png`。约2.378/2.756m均miss0，空挥没有Boss处命中爆发，投影仍解释挥击范围。`V11_ALPHA04_MELEE_REACH.json`、`V11_ALPHA04_MELEE_PEAK.json`。不同次实际移动有正常漂移，以JSON实距为准，不将期望文件名当精确位置；本轮未声称恰好2.25m重新取样。该可见能量解释已清除原P1-近战呈现-06。

alpha03峰值JSON曾被根代理复用脚本时意外写入当前数据；现已在同一冻结8886重跑原独立脚本恢复JSON及四张同名图。`V11_ALPHA03_MELEE_PEAK.json`与`alpha03-melee-peak-*.png`现在是同候选复跑，非原逐帧采样；复跑约2.252m仍hit4且无协议投影，原缺陷结论不变。

### 三权目标与核心/出口状态

使用明确隔离的DEV `fixtureCampaignUi`分别核对123血/0血未开门/0血已开门；目标与freeze-chip分别为击破核心、核心停机等待、出口已开去场后中央。`V11_ALPHA04_CORE_DEFEAT.json.fixtures`及`visuals/alpha04-ui-core-{1,2,3}.png`。这是UI分支隔离检查，不是自然取得授权/击破核心证据；自然三权进程仍由此前alpha03及根alpha04实战另行证明。

### 自然失败与结算后动画

新开主线不输入战斗，正常时钟约26.7秒自然失败，tick1524、HP0、结算画面。Defeat模型activeTime由.0474前进到1.0/activeDuration1.0，同时battle tick持续1524，held为空，场景音频为defeat；截图 `visuals/alpha04-defeat-{early,later}.png`，数据 `V11_ALPHA04_CORE_DEFEAT.json`。无Runtime错误。没有人工写结果或快速推进；本项未复做重试/胜利，根另验胜利分支。

### file冷启动与三视口

实际file载入1366×768、844×390、390×844，真实鼠标/键盘触发P拒绝、自然预测不足拒绝、学习详情开闭。完整拒绝文案可见，触点中心无覆盖，详情冻结计时、关闭后恢复，Runtime错误为空。`V11_ALPHA04_FILE_HUD.json`、`visuals/alpha04-file-hud-*.png`。这是桌面模拟窄屏，不称为真机性能或真人手感验收。

另实际file设置打开暂停、关闭恢复；鼠标启用柔和特效后重新冷载入仍为柔和，file中DEV接口不存在。`V11_ALPHA04_FILE_SETTINGS.json`与`visuals/alpha04-file-settings.png`。冻结DEV8888真实J在柔和模式约2.124m命中4伤，较淡的刀尖连接/范围刃仍可见，未退回完全无外延的隔空判定；`V11_ALPHA04_MELEE_SOFT.json`、`visuals/alpha04-melee-soft-0.13.png`。这是柔和模式呈现检查，不把设置暂停等同根发现的后台隐藏暂停。

## alpha03冻结候选当前结论：NOT_READY

独立核对包 `work/v11/alpha03/dist/背叛算法.html` SHA256 **`B3B5A091112C6518D7DD608C9749BF2F5BA5E487761D332922B576C8CEE9C0A2`**，冻结DEV8886。本轮自然验证已清除alpha02的三权常驻目标P1，但完整招式接触帧审查新发现 **P1-呈现-05：G防反的攻击被chip受伤Hit动画覆盖**，以及 **P1-近战呈现-06：J短刀有未解释的隔空命中**。不是沿用旧问题卡交付，详见下面直接证据。根代理另经源码补查发现三权带血observe期freeze-chip仍误称出口已开，归入原主线P1的漏网子项，alpha04还需直接回归该chip；本审核未冒称在自然对局恰好拍到该短暂fallback。

已确认的改进：

- 正常连续时钟实际按键取得三权时，Boss尚1190血，`visuals/alpha03-independent-real-auth-3.png`明确显示「三权齐备·击破裁决核心」「核心1190/4200·权限3/3」，没有继续要求取证/≤0。同局后实际z=-12.040通关，墙钟103.192秒、游戏101.8秒、39HP、26更新，无Runtime异常。`V11_ALPHA03_REAL_PLAY.json`的`threeAuthTarget`是第一份3权游戏快照同步读取、早于100ms UI刷新，仍含前一份2权文案，**不作为失败证据**；下一绘制的真实截图已正确，不把正常UI刷新间隔误报回归。
- fresh界面的目标已经显示「按U展开录痕场」，而非让玩家未按U就等待；`alpha03-ground-run-right.png`等自然截图可见。alpha02该P2清除。
- 实际跑右、反向、停步、G四向和自然受击，按需采样7873足部真实变形顶点：各样本below5mm/below2cm/nonfinite均0；自然Hit时minY为浮点0、支撑low2约4.98mm。`V11_ALPHA03_GROUNDING.json`与`visuals/alpha03-ground-*.png`。不是复述作者夹具数值。站立/迈步支撑比alpha02进一步改善，非战斗转向有可见过渡。
- 新IK与14条实际战斗接触路径直接回归，`V11_ALPHA03_CONTACT_GROUND.json`。所有样本below2cm=0、无非有限数值；最小值中的约-0.26mm是亚毫米差异，不夸大成穿地。一个名为guard-to-attack的自然采样被真实敌击打断后处于Hit，不把这个被打断样本冒充攻击过渡通过；真正防反的单独接触审查反而发现下述P1。

### P1-呈现-05：G格挡后J/H逻辑反击时仍播放Hit，防反动作不能按判定时点表现

复现：新开主线，按住G，实际格挡Boss第一击；松G后立即新按J。独立正常时钟日志为147 guard+hit（3点chip）→148 guard-counter开始→155实际命中17伤。tick156游戏`move=guard-counter`，模型却`activeState=hit, activeClip=Hit`。`V11_ALPHA03_CONTACT_GROUND.json`的GJ，截图`visuals/alpha03-contact-GJ.png`。肉眼所见是承伤/近站姿，防反已经造成伤害；不能仅因17伤正确就说商业攻击呈现成立。

原因：`zeroState`把`hurtFlash>0`排在合法activeMove之前，格挡chip同样设置约.25秒hurtFlash，因此覆盖了.12秒起手的guard-counter整个接触段，guard-heavy的起手也受影响。真正的未格挡受伤会取消动作，与chip的合法防反应区分。

最小修复：真实硬直/未挡伤控制Hit；合法开始的防反攻击不能被残留chip hurtFlash遮住。可以把有效activeMove优先于仅残留的hurtFlash，或者为chip使用独立防守冲击表现。保留真正受伤的动作取消与Hit，不能为了显示反击而让未挡攻击仍继续出刀。下一包需自然G→J/H接触时实际播放对应攻击，再做未挡伤阴性对照。

### P1-近战呈现-06：J短刀在可见大段空隙外造成伤害，刀轨没有解释判定外延

应根代理要求，先看实际画面，不仅因range=2.3就判断。冻结alpha03，真实WASD摆距、真实J出招，实际发生接触后仅将当前时刻冻结取诊断侧视图；没有advance、写入人物位置/血量/动作/结果。`V11_ALPHA03_MELEE_REACH.json`、`visuals/alpha03-melee-side-{1.3,2,2.23,2.65}.png`。实际接触中心距约1.502/2.001/2.252m均hit4，约2.759m确实miss0，逻辑距离边界存在，不是全场自动命中。

在2.00与2.252m图中，刀尖及短刀轨都停在零身前，至Boss仍留明显空白，Boss却已后仰掉4伤；没有可读的能量外延把这把短刃与命中靶点连接。又补约2.25m的.10秒起手、.133秒命中、.183秒活动期对照，`V11_ALPHA03_MELEE_PEAK.json`、`visuals/alpha03-melee-peak-{0.09,0.115,0.175}.png`；并非只抓到晚收势才声称刀没接触。不同次拍摄位置有正常实际漂移，以日志实际距离为准，不把文件名所写期望距离当精确数值。

最小修复可二选一：若保留协议能量近战的宽容判定，必须从刀尖发出与真实命中区相符的短促能量刃/冲击波，实际hit才在目标处爆发；仅把粒子放在远处Boss身上不能解释能量如何抵达。若坚持纯物理刀斩，就用合理接近位移、接触伸展与相符判定；不要求盲缩range或盲增lunge破坏既有节奏。目标是眼睛能读懂这4伤怎样从当前武器抵达对手。

### alpha03音频输出直接回归

对本候选file路径复做实际输出旁零音量分析支路：音乐RMS约.00748，真实J交锋约.01026；静音后RMS/peak均0；Esc后context=suspended且时间1.86133s，等待400ms不前进；恢复到running、时间2.21067s、非零波形。`V11_ALPHA03_AUDIO_SIGNAL.json`。新增17种cue的分层代码可追溯，但没有把这几个输出采样写成已经主观听辨过全部17种声音，扬声器听感边界不变。

## alpha02冻结候选当前结论：NOT_READY

包：`work/v11/alpha02/dist/背叛算法.html`，独立核对SHA256 **`D2B5A83CB2E1415411E6CC5DEFAF58459B8E43B23FBEACCF4F555458E27E8D4D`**；源码冷副本8884与作者持续开发8883分开。本轮仍有一个开放P1：**三权齐备后目标错误地继续要求取证回写，并显示下一门槛≤0**，详见P1-主线引导-04。另有fresh开局“等U完成”而非“先按U”的P2。不能提前用alpha02宣布v1.1全部完成。

alpha02已独立确认的修复和直接回归：

- 原Guard静态移动P1、成功F即时J丢失P1，在本候选中有实际动作/按键与此前证据支持清除；原H无反馈P2已实质解决。
- H受击后的等级/伤害同源修复通过自然操作：长按H实际受敌击tick147掉12血，159新charge≈.032，179释放进入普通heavy，199命中21，未偷用旧长按timer得到35。`V11_ALPHA02_PRESENTATION.json`。
- file路径三视口1366×768/844×390/390×844复测实际P拒绝、自然缺预测拒绝、完整toast、计时/角色/地面可见、实际鼠标学习反馈开闭冻结/恢复，无Runtime异常。`V11_ALPHA02_FILE_HUD.json`、`visuals/alpha02-file-hud-*.png`。这是窄屏模拟，不称为手机硬件性能验收。
- 冻结8884正常时钟实际按键完整主线再次获胜：墙钟119.559秒、游戏117.5秒、17HP、三权、z=-12.0079。比此前迭代局的94.2秒/100HP更差；不隐藏该差异，也不据自动反应局计算真人难度。`V11_ALPHA02_BOSS_FAIRNESS_REAL.json`。
- 同局记录33套Boss计划，真实出现6种；对每套已锁定hits几何与时刻跨后续输入逐次比对，`mutatedPlans:[]`，最短第一击前摇0.7秒。另开纯正常F/K防守局，不改seed或计划，在第31套/墙钟84.362秒自然出现第七类frost-seal：1.2秒预警，tick5046真实执行、生成radius2.2审计场并被F防住。`V11_ALPHA02_FROST_NATURAL.json`、`visuals/alpha02-frost-natural-{warning,impact}.png`。合计七类均为自然实际出现，没有用预置图凑七招覆盖。

在实际警示图中，圆/扇/直线和双点不同预警可辨，未发现锁定后偷偷跟随未来输入的几何改写。短时/完整自动按键证据都不等于真人主观手感、扬声器听感或真实移动设备验收。alpha01资产时间轴失败候选未被当作通过版本；alpha02根代理的156项程序检查可作补充，不冒充本审核者执行全部测试。

2026-12-01（Asia/Shanghai），首批基线复审约02:26–02:36。用户追加持续打磨至08:00、07:00开始无配音Demo录制；本审核者在07:00前没有录制最终Demo。

**本轮状态：NOT_READY。** 这是追加“全部招式、手感、动作骨骼继续磨”的新一轮质量目标，不能用v1.0历史READY豁免。已交付v1.0保持只读，未修改游戏源码、模型、构建或发布文件；审核者只新增独立检查脚本、证据与本报告。

基线：`G:/ai创造者优秀/outputs/背叛算法-完整主线-v1.0.0.html`，SHA256 `A132B372ED5E5A9CE897573B03F50AC6CF66AE122F55477B161FE47E26178B9B`。本轮先以file路径实际键盘、鼠标操作，未以作者托管策略代替手感审查，也未启用会被巨大dataURI淹没的Network域。后续新dev/冻结包证据须另标版本。

## 已确认问题

### P1-主线引导-04：三权齐备后仍指引取证回写，并显示下一门槛≤0（alpha02开放）

真实正常时钟完整对局中，已经授权3/3、Boss剩287血时，常驻目标仍为「取证，再用P/I回写」，计数显示「凭证0·权3/3·≤0」。`visuals/alpha02-boss-kind-shock-seal.png`，完整计划和最终通关记录`V11_ALPHA02_BOSS_FAIRNESS_REAL.json`。未预置授权或血量。

实际下一步应为击破裁决核心。新的取证/回写已不是撤权必需，≤0也不再是可追求的下一授权条件；目标会把首次玩家继续送回取证循环。自动策略知道规则仍可赢，不能用此豁免主线末段引导错误。

最小修复：目标、计数、详情均优先判断`authorizations>=3 && bossHp>0`，改为「三权齐备：击破裁决核心」，展示剩余核心血量并隐藏下一授权门槛。已有凭证可继续提示是追加伤害资源，但不应要求再发证才能击破核心。之后核心归零才切为沿亮线真正离场。该P1须在下一冻结包自然取得三权后复查。

### P1-输入-03：成功F后立即短按J被吞（已在v11迭代冷载入独立确认修复）

旧迭代真实连续时钟日志：tick141开始parry，147真实振刀成功，立即短按J没有任何riposte；之后受到下一轮敌击。`V11_REAL_INPUT_ROUTES_PRE_F_FIX.json` 的FJ完整日志保留。定位为成功F时仍处parry active，只有dodgeCounter能绕过canChain，而普通输入缓冲只覆盖recovery，故成功火花出现后马上短点J会被吞。

v11窄门修复后的独立冷载入：tick140开始parry、147成功、149新的短按J取消当前parry进入riposte，154实际命中27伤。`V11_REAL_INPUT_ROUTES.json`。这是自然敌击与真实键盘操作，不是直接调用act或写入counterWindow。未成功F不允许提前取消的阴性对照仍列后续确认；不把正常一次成功反击扩大成所有输入系统均已验收。

### P1-动作-01：持盾移动是静态防守姿态整身平移，存在明显脚滑

复现：新开主线，按住G同时按D约0.6秒，或同样操作向其他方向移动。上身持盾，脚保持同一防守姿态，人物与光圈在地面平移，缺少下肢交替步态。真实连续时钟截图 `visuals/v11-baseline-guard-move-a.png`、`v11-baseline-guard-move-b.png`，输入/体力证据 `V11_BASELINE_BROWSER.json`。

此问题有独立资产证据，不只是静态截图推测：直接从**只读交付HTML内嵌的GLB**解析，ZERO Guard剪辑18根骨骼、各13帧的rotation四元数全部恒定，包含Hips、Left/RightThigh、Shin、Foot；`V11_BASELINE_ANIMATION_TRACKS.json`。防守移动允许约1.8m/s，渲染却持续用这一静态Guard，必然产生静态姿态搬运。普通Run动画数量、是否加载成功都不能抵销该现象。

最小修复：防守移动保持上身盾姿，给下身加入与实际速度/方向相位匹配的步态，或独立guard-walk。验收应在前进、后退、左右四向、站停切换实际观察脚落地与位移；不能直接禁用已承诺的防守移动来躲过质量问题，也不能让盾上身在跑步时丢失。

迭代局部复查：8883新载入已进入`guard-move / GuardMove`，真实G+D两帧中左右腿/脚出现交替变化，上身仍保留盾姿，`V11_NEW_PRESENTATION.json`、`visuals/v11-new-guard-a.png`、`v11-new-guard-b.png`。原“18骨静态搬运”P1在该迭代快照中清除；四向足锁、侧移方向与步频精度尚有P2打磨空间，不因缺高级IK无条件拒绝。

### P2-输入反馈-02：H蓄力期间没有任何蓄力姿态、进度或完成反馈

复现：新开主线，按住H约650ms。人物仍是待机持刀，体力100，画面没有“正在蓄力/已满蓄”信息；松开后才开始重击并造成35伤。`visuals/v11-baseline-charge-hold.png`、`v11-baseline-charge-release.png`。实际操作成功造成蓄力伤害，故不是“按键无效”或“蓄力未实现”。

影响：玩家不能判断H是否已被接受、蓄力阈值何时满足，释放节奏全靠猜；这轮要求全部招式商业打磨，应优先补齐。

最小修复：按住后有可取消的蓄力预备姿态与克制的刀刃聚能，达到有效满蓄阈值给一次短亮/不同音色或进度标记；松开后的接触仍沿用真实攻击判定。不要仅补说明文档，或者用大范围光效遮挡敌人预警。需要同时检查H在轻击后的突刺/横扫分支与满蓄优先级，避免输入反馈承诺一种招式、实际进入另一种分支。

迭代局部复查：新ChargeHeavy确有持刀预备、聚能圈、H百分比和满蓄颜色，`visuals/v11-new-charge-partial.png`、`v11-new-charge-full.png`，原“按住毫无反馈”已解决。但补出P2同步问题：反馈原按.65秒满蓄，实际旧release门槛.8×.65=.52秒；自然受击后tick160血108、charge≈.05，仍使用旧按下时间释放得到charged-heavy35。证据`V11_NEW_PRESENTATION.json`。根代理已接受统一共享阈值和释放数据源，等待自然复查；不将待修代码当作已验收。

## 首批确认成立与未误报的项目

- 近身实体圆碰撞存在。本轮W靠近仍被身体半径推开，没有把“允许贴身/衣袖接近”误报为完全没有碰撞。外套/武器具体穿插仍需逐招接触帧继续看。
- 真实鼠标右拖约180°后仍能看见双方并进行J攻击，本轮不因没有锁敌快捷键就凭空判P1；墙边/高低俯角、战斗中镜头丢失尚待场景采样。
- H松开实际可以产生35伤，G移动实际消耗体力，不能把视觉打磨缺陷写成逻辑未实现。
- 历史主线/撤权/离场证据继续保留，但它们不替代本轮全招式、骨骼和攻守节奏覆盖。

## 独立真实音频链检查

对只读file包做诊断支路：只在实际输出接点旁增加零音量分析支路，不改变原扬声器信号与游戏逻辑。真实用户手势开始，读取AudioContext时间与最终输出波形；原文件未改。`V11_BASELINE_AUDIO_SIGNAL.json`。

- 开始后state=running，音乐输出RMS约0.00720；实际按J交锋时RMS约0.01026，输出峰值约0.0336。
- 真实点击静音后输出RMS/peak均为0；取消静音恢复非零信号。
- Esc暂停后state=suspended，context时间1.872s，等待400ms保持1.872s；恢复后running、时间继续至2.2s并输出非零信号。暂停时分析器返回旧缓存波形，不被误报成暂停漏音。

这证明生产包确有实际运行的音频输出链、静音和暂停机制，**不证明本代理听过扬声器，不等于主观音乐审美/混音验收**。不同挥空/命中/闪避/振刀/格挡/受伤/反证音色的主观可辨性、警告音是否被音乐遮蔽仍需实际听感判断；不因使用合成器本身判不合格。

## 本轮后续覆盖清单与证据状态

### 独立完整正常时钟主线（v11迭代快照）

已用自写策略实际发送CDP键盘WASD/J/U/P/I/K完成主线：墙钟96.486秒，游戏自然时钟94.2秒，剩100HP，三授权，4200伤害，26次Q更新，实际坐标z=-12.029才胜利。阶段授权墙钟约3.8/34.1/67.2秒。`V11_INDEPENDENT_REAL_PLAY.json`、`visuals/v11-independent-real-auth-{0,1,2,3}.png`、`v11-independent-real-end-shot.png`、`v11-independent-real-summary.png`。

全程未调用manual/advance、未修改hp/权限/result；是正常连续浏览器时钟，墙钟与游戏时钟差包括实际命中停顿等。读取与屏幕冻结几何/倒计时同源的快照做自动精确反应，故可作为真实输入/完整闭环/连续运行证据，**不能作为人类反应难度或盲玩成功率**。音频到胜利时仍running，34活动声部、voiceLimit96、dropped0，未观察到本局不受控叠音迹象。未录制07:00前最终Demo。

### 取消、缓冲与P负例（v11迭代快照）

独立实际按键，`V11_CONTACT_CANCEL.json`：

- J起手超过.05秒后K：合法取消，日志cancel reason明确，闪避充能2→1；J活动期K：不取消、充能保持2；恢复期K：正常取消。这证明取消规则在真实输入下有区分，没有把所有防御都泛化成无限取消。
- 恢复前段约.3秒提交H，tick29合法衔接thrust，tick40命中16，短输入没有丢失；JSON采样时pending可能已被当帧消费，不把字段null误报缓冲未实现。
- 实际取得target1凭证后退到约5m，P在tick278明确挥空0伤，凭证保持、授权0；之后近身再次尝试P时被敌击在起手取消，凭证仍保持。第二次没有实际命中，**不得把名为pHit的诊断字段当作命中成功**。真正P命中撤权另有完整正常时钟主线证据；该负例说明挥空和中断都未提前消费。

### 新F窄门阴性对照

`V11_NEW_PRESENTATION.json`中未成功F时立即短按J，只有parry tick5开始、tick25结束，没有riposte或提前普攻。结合成功F→J149的正例，支持窄门没有放宽未成功F的取消规则。

### v11迭代首轮真实输入14条覆盖

在8883载入当次模块后，仅屏蔽Vite热重载通知，避免作者保存造成整页重启；不改战斗输入、状态、时间或资源。实际键盘、正常连续浏览器时钟；按可见计划的对应内部快照精确安排防御时机，因此可证明合法衔接与动画事件运行，**不能证明真人难度或反应手感**。记录 `V11_REAL_INPUT_ROUTES.json`，截图 `visuals/v11-route-*.png`；未冻结，后续包仍需定向回归。

| 实际输入 | 已观察动作与真实命中 | 说明 |
|---|---|---|
| J→H | thrust，16伤 | 轻重分支成立 |
| J→J→H | sweep，21伤 | 横扫分支成立 |
| K中新增J | dash-attack，13伤 | 实际闪避进行中派生 |
| K结束后新增J | dodge-follow，13伤 | 后续追击分支 |
| U→J | skill20、skill-follow18 | 记录场及追击 |
| O→H | frost-field0、frost-shatter24 | 主线O不应伪造场伤，实际为0 |
| 成功F→即时J | riposte，27伤 | 已独立确认新窄门修复 |
| G真实格挡→J | guard-counter，17伤 | 自己承受3点格挡伤，并非无伤 |
| G真实格挡→H | guard-heavy，28伤 | 防守重反分支 |
| 真实极闪→新增J | dodge-counter，34伤 | 没有改无敌或反击窗口 |
| U场内真实极闪→J | arc-counter，38伤 | 场内派生 |
| 三次实际F与反击后H | stagger-punish，75伤 | 58×1.3取整，失衡由实际交锋积累 |
| 能量实际积累后I | ultimate，117伤 | 处失衡90×1.3，无凭空补能 |
| 真实U/L取证→躲完整敌招→I | field-ultimate，基础90伤并消费凭证 | 凭证在tick327真实签发target1；未以预置证明 |

上述截图多处于实际接触后约80ms，不能单张替代每条完整动画的起手/接触/收势评审；后续仍按具体姿态问题提出，不凭出招日志就宣布全动作完美。

下列为待覆盖项目，不是虚报已经验收：

| 面向 | 要检查的实际路径 | 本轮证据状态 |
|---|---|---|
| 轻重连段 | JJJ、JH、JJH、H短按/蓄力、移动中切入与收势 | H蓄力与近身重击已实际操作，其余逐招追加 |
| 防御派生 | K新按J、极闪J、F→J、G→J/H、失衡H | 持G移动确认P1；其余需自然防御窗口与具体衔接实测 |
| 协议技能 | U→J、O→H、P有证/无证/挥空、I普通/有证/消费层数 | 历史规则证据成立，本轮还需完整动画/音画和输入反馈覆盖 |
| 输入/取消 | 起手闪避取消、恢复取消、.15s缓冲、按住J与新按J、长按H中断 | 查源码只作为定位，不能冒充实际手感完成 |
| 骨骼/脚步 | 四向走跑、guard-walk、冲刺、转向、贴身、受击 | Guard静态轨道已确认，其他待逐动作 |
| Boss公平性 | 冻结不读未来、二连独立预警、红招不可F、反证失败原因 | 历史机制证据成立，新战斗节奏继续现场采样 |
| 镜头/首次理解 | 出生/墙边/旋转/缩放/窄屏、无源码新玩家路线 | 已旋转180°实际攻击；其余待追加 |
| UI/音频/性能 | 可见可点、暂停归属、音量、输出信号、持续负载 | 真实输出链已测；本轮覆盖不代替真实设备和主观听感 |
| 闭环 | 自然失败重开、带三权击破与实际离场、结算清理 | 历史完整路径可用，后续冻结直接回归 |

新P1清除前维持NOT_READY。07:00后录制若使用预置状态或拼接镜头，须在证据中明确，不把它写成自然整局通关；本报告不批准提前录制最终Demo。

## 07:00后无配音Demo验收准备（仅清单，未录制）

建议主片优先展示一局可理解的真实因果链，动作花样放在短独立章节，避免为了塞满全部派生把主线剪成难懂的命中集锦。

| 段落 | 必须让观众看见 | 验收要点 |
|---|---|---|
| 开始界面3–5秒 | 标题、零与先知、180秒复核冲突、按下开始 | 菜单KV只作主视觉，不伪称实机 |
| 取证与冻结 | U区域内同类行为计数增加，先知作出明确预测 | 停留足够读到3条与冻结内容，不能只闪过 |
| 反证与回写 | 完整反制零伤落空→拿凭证→P真实命中→权限变化 | 发证与撤权分开可辨，不能只叠“反证成功”字幕 |
| 战斗章节 | JH/JJH、一次真实F或G反击、蓄力预备/接触、协议技能 | 姿态与接触清楚，预警不被剪辑或特效掩盖 |
| 核心与离场 | 三权、核心归零、门实际打开、玩家跨门、退HUD收镜 | 不能从Boss倒下直接跳胜利页 |
| 结算3–5秒 | 结果、用时、伤害/权限与可重开入口 | 不裁掉失败/重开意义；不用虚构评分 |

录制后独立核验：画面完整可解码、无配音、确有游戏原声且暂停段不漏旧战斗、没有音轨全静音或削波；片中显示的包与最终交付哈希一致；若是自动按键标开发演示，若有重开/拼接不冒充一次真人手打。真实手机与真人体验边界继续保留。当前只准备检查标准，不提前产生最终视频。

