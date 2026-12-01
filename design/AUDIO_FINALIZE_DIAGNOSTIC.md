# 录制音频收尾独立诊断

2026-12-01。只读8957旧冻结、独立headless Chrome，不改正式脚本或游戏，不重复通关。隔离结算使用明确fixture，**全部为音频收尾诊断，不是实际通关证据**。

## 已定位的可复现边界

4MiB合成Blob：FileReader在页面内完成约21.6ms，dataURL长5592431字符；每次65536字符分块经同CDP helper取回，约1215ms完成。随后一次Runtime.evaluate返回整条相同字符串，**30秒CDP timeout复现**。因此此环境下存在大字符串一次返回的可复现传输问题；不是FileReader本体必然挂起。尚不能仅凭此断言take02唯一根因，但与其大音频一次evaluate导出高度相关。去await AudioContext.close本身不足以证明问题已解决。

第二个4MiB非零模式字节Blob用于字节一致性验证：页面原Blob SHA256与Node端分块拼接base64解码SHA256均为`fa2797ae7c45bdf5d8ad88f4704ec73263b1a1642ccb0c0fa89e67435aadabc6`，原/导出均4194304字节；65536字符×86块，629ms完成，byteExact=true。这只是合成字节传输验证，不伪装为真实录音。

## 三种实际短录音状态

实际游戏mix→独立AudioContext/MediaStreamDestination→MediaRecorder(opus)，无麦克风。均成功导出webm且零浏览器异常：

| 隔离状态 | stop到onstop | FileReader | await clock.close |
|---|---:|---:|---:|
| fixture结算后screen=summary、victory、两clock running | 0.6ms | 3.1ms | 0.6ms |
| 游戏暂停/context suspended，capture clock running | 0.3ms | 1.4ms | 0.8ms |
| 故意suspend capture clock | 0.1ms | 0.8ms | 0.1ms |

所以“结算或游戏暂停必然使MediaRecorder.stop/close挂住”在这三组短实验不成立。短样不能排除长录资源压力下的其他问题。

## 建议与落实边界

推荐页面内保存FileReader结果，只返长度/状态；固定65536字符分块取回并校验拼接解码字节；保留stop/dataavailable/onstop/reader/transfer/close分阶段日志与超时。主审核已告知将正式收尾改为分块，本审核没有修改正式文件。最终正式take仍需验证实际音频导出和编码完成。

证据目录：`C:/Users/吴海睿/.codex/visualizations/2026/11/30/01a22b96-6762-78c2-8dfc-f9694214642a/independent-audio-finalize/`。含diagnostic.json及三份实际短webm、transport.json、chunked-hash-verification.json；对应work诊断脚本位于该父目录。容量首试单次返回超时原样记录，未写成成功。

自有Chrome9479–9482均已关闭；未启动或关闭主审核8957服务，没有bringToFront。
