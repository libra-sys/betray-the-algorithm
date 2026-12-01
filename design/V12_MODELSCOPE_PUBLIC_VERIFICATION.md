# ModelScope Studio public runtime verification

## Run record

- Verified: 2026-12-01 09:19–09:24 UTC (17:19–17:24 China Standard Time).
- Browser: independent Playwright Chrome session, Windows, 1366 × 768.
- Canonical page: <https://modelscope.cn/studios/libra4869/betray-the-algorithm>.
- Public app host: <https://libra4869-betray-the-algorithm.ms.show>.
- The canonical Studio page reported `运行中`. Its embedded iframe loaded the game host; the game was exercised inside that iframe, not merely on the direct host. The clicked landing link navigated the iframe to `https://libra4869-betray-the-algorithm.ms.show/play.html?npc=offline`.
- The release owner identified the deployed source runtime as `36ecfb2`, standalone build SHA-256 `fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`, and Studio/gitspace ID `84ebe55`.

## Results from the canonical embedded app

| Check | Observed result |
|---|---|
| Studio page and iframe | PASS. Canonical page returned HTTP 200; Studio status settled on `运行中`. The iframe initially showed the public landing page; I clicked its “进入裁决庭” link and verified that the child frame itself navigated to `play.html?npc=offline`. |
| Character models and start | PASS. In the child frame, `.asset-note` reported “人物使用ZERO / ORACLE正式战斗模型。” and the start button was enabled. The app loaded as production: `window.__learningTest` was absent. |
| Actual attack damage | PASS. From the iframe menu I clicked start, then sent real keyboard W+J input (held about 520 ms) followed by two J presses. The boss HUD changed from 4200/4200 to 4178/4200; the event text showed “J连段第3击 · 12”. No debug hook or injected state was used. |
| Offline NPC | PASS. After returning to the menu, I opened role communications and sent “你是谁？”. The selected mode and source both read “离线规则对话”; ARCHIVIST returned the expected local rule-based response. The child frame's `performance.getEntriesByType('resource')` contained zero `/api/` requests. |
| Game resource/API errors | PASS for the embedded game checks. The `ms.show/play.html?npc=offline` request returned HTTP 200; six embedded character-resource blob requests also returned 200. No `/api/` request was made by the app, and its production test hook remained absent. |

The Studio container itself logged two console errors and nine warnings during this run: an unauthenticated Studio `/api/v1/users/login/info` request returned 401, and a Studio-supplied jQuery script reported that `unload` is disallowed by Permissions Policy. These came from the host page, not the embedded game's offline API path. They are retained here rather than reported as a clean Studio console.

## Screenshots

- [Canonical Studio page with landing page embedded, 1366 × 768](evidence-v12/modelscope-canonical-1366x768.png)
- [Actual combat in the canonical Studio iframe after the W/J attack, 1366 × 768](evidence-v12/modelscope-canonical-iframe-combat-1366x768.png)
- [Offline NPC rule reply inside the canonical Studio iframe, 1366 × 768](evidence-v12/modelscope-canonical-iframe-offline-npc-1366x768.png)

## Boundaries

This check exercised the public static/offline experience only. It does not claim a cloud 4B model deployment or complete campaign run. The iframe attack run ended in defeat after time elapsed while the page remained unattended; the recorded boss damage occurred before that result. I did not use the direct `ms.show` host as a substitute for the canonical iframe, and did not inspect private environment variables or change application code.
