/** A static trial keeps all inference credentials and local endpoints off the site. */
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const output = resolve('work/pages-site');
await mkdir(output, { recursive: true });
const game = await readFile('dist/背叛算法.html');
const icon=(await readFile('index.html','utf8')).match(/<link rel="icon"[^>]+>/)?.[0]??'';
await writeFile(resolve(output, 'play.html'), game);
await cp('public', output, { recursive: true });
await cp('LICENSE', resolve(output, 'LICENSE'));
await writeFile(resolve(output, '.nojekyll'), '');
await writeFile(resolve(output, 'index.html'), `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="背叛算法：让先知记住你的习惯，再改变策略。第三人称3D浏览器动作短篇。">${icon}<title>背叛算法 · 第零号裁决庭</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:32px;color:#edf1e7;background:radial-gradient(ellipse at 80% 15%,#234b4c 0,transparent 50%),#0c171d;font:16px/1.75 system-ui,'Microsoft YaHei',sans-serif}main{width:min(820px,100%);border-left:3px solid #9ad7c7;padding:28px clamp(20px,5vw,60px);background:#11232b99}small{letter-spacing:.18em;color:#a6d1c6}h1{font-size:clamp(36px,7vw,66px);line-height:1.15;margin:24px 0 12px}h2{font-size:18px;font-weight:400;letter-spacing:.12em;color:#b5c4c5}p{max-width:660px;color:#c4d0d0}.launch{display:inline-block;background:#d9e9ce;color:#12242a;text-decoration:none;padding:14px 30px;font-weight:750;margin:20px 20px 16px 0;clip-path:polygon(5% 0,100% 0,95% 100%,0 100%)}a{color:#b0dfd0}footer{border-top:1px solid #5a777366;padding-top:20px;margin-top:30px;font-size:13px;color:#a7b9ba}.mode{color:#d3dfb9;font-weight:650}a:focus-visible{outline:3px solid #fff;outline-offset:5px}</style></head>
<body><main><small>BETRAY THE ALGORITHM / WEB DEMO</small><h1>背叛算法</h1><h2>第零号裁决庭</h2><p>让先知记住你的习惯。等它锁定，再改变。<br>以真实行动取得反证，撤回三份裁决权限，走出裁决庭。</p><a class="launch" href="./play.html?npc=offline">进入裁决庭 ››</a><a href="https://github.com/libra-sys/betray-the-algorithm">源码与本地模型版</a><p class="mode">此网页为静态试玩：战斗学习算法在浏览器运行，NPC使用明确标记的离线规则对话。</p><p>真实4B模型对话需按源码说明启动游戏服务与推理服务；本页没有云端模型接口，也不能访问访客电脑上的本机模型。角色资源已内嵌，首次加载约25MB；建议桌面Chrome或Edge，并开启WebGL2。</p><footer>WASD移动 · J连击 · H重击 · K闪避 · F振刀 · G防守 · U/O/P/I协议技能<br>角色模型与插画为AI生成；自编源码MIT，美术及第三方素材遵循各自许可。<a href="./AI_ASSET_CREDITS.md">素材声明</a> · <a href="./THIRD_PARTY_NOTICES.txt">第三方许可</a></footer></main></body></html>`);
console.log(JSON.stringify({output, gameBytes:game.length, gameSha256:createHash('sha256').update(game).digest('hex'), mode:'Static browser learning and offline rule NPC. No hosted LLM inference.'}));

