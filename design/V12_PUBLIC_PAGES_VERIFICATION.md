# GitHub Pages public playtest verification

## Run record

- Verified: 2026-12-01 08:41–08:49 UTC (16:41–16:49 China Standard Time).
- Deployment: GitHub Actions Pages run `46608909708`, commit `77ca53a` (as reported by the release owner).
- Public entry: <https://libra-sys.github.io/betray-the-algorithm/>.
- Browser: isolated Playwright browser, Chrome 158 on Windows, viewport 1366 × 768. The tested page was served from the public HTTPS origin; no local preview or development server was used.
- The first pass below records deployment `77ca53a`; the final deployed corrections are separately rechecked in the later section.

## Observed results

| Check | Result |
|---|---|
| Landing page and offline disclosure | PASS. The live landing page states that browser learning runs offline and NPCs use clearly marked offline rules; it says there is no hosted model endpoint. The “进入裁决庭” link resolves to `/play.html`. |
| Credits and license links | PASS. `AI_ASSET_CREDITS.md`, `THIRD_PARTY_NOTICES.txt`, and `licenses/kenney-audio-CC0-1.0.txt` each returned HTTP 200. The notices contain the Kenney CC0 reference. |
| Play entry | PASS. `/play.html` returned HTTP 200 and loaded the playable scene. The live status text changed to “人物使用ZERO / ORACLE正式战斗模型。” and the start button became enabled. |
| Real combat damage | PASS. In the live mainline, keyboard input (W plus J, followed by two J presses) produced a real J combo hit. The boss HUD changed from `4200 / 4200` to `4178 / 4200`; the combat event displayed `J连段第3击 · 12`. No test hook or injected game state was used. |
| Production test hook | PASS. `'__learningTest' in window` evaluated false on the live play page, during combat, and in NPC dialogue. |
| Offline NPC dialogue | PASS with an explicit offline selection. The role chat opened from the menu; after selecting “离线规则对话” and sending “你是谁？”, ARCHIVIST returned a local rule-based reply. |
| Resource and console errors | PARTIAL. Main play page/model resources and the three license documents returned HTTP 200, with no console errors before opening NPC dialogue. The landing navigation also requested `/favicon.ico` and received HTTP 404. Opening NPC in its default auto mode requested `https://libra-sys.github.io/api/npc/status` and received HTTP 404, with one corresponding console resource error. Switching NPC mode to offline worked. |
| Visible release label | ISSUE observed. The play menu displayed `V1.2 · DEV` in its lower-left corner even on the public deployment. |

## Screenshots

- [Public landing page, 1366 × 768](evidence-v12/pages-public-landing-1366x768.png)
- [Play menu with both character models ready, 1366 × 768](evidence-v12/pages-public-models-ready-1366x768.png)
- [Live combat after actual damage, boss at 4178 / 4200, 1366 × 768](evidence-v12/pages-public-attack-damage-1366x768.png)
- [NPC reply in explicit offline mode, 1366 × 768](evidence-v12/pages-public-npc-offline-1366x768.png)

## Boundaries

This is a public browser smoke test, not full campaign completion, a human visual-quality review, or a device compatibility matrix. The first untouched run ended in a real defeat (zero damage); the separate short attack run then demonstrated actual damage. The default NPC auto-configuration probe and root favicon produced the HTTP 404s recorded above.

## Final published build recheck

- Verified: 2026-12-01 08:56–08:58 UTC (16:56–16:58 China Standard Time).
- Deployment: GitHub Actions Pages run `46611145247`, commit `36ecfb2` (release owner report). The release owner reports the standalone HTML SHA-256 as `fbe8b7e33ae2125598b74f2e381e2f6a24ee25f840dfc867b74627deca6b7fb2`.
- Browser: same isolated Playwright Chrome session, 1366 × 768.
- The landing page launch link now resolves to `https://libra-sys.github.io/betray-the-algorithm/play.html?npc=offline`.
- Landing favicon is an embedded SVG data URL; neither the landing nor game performance entries requested `/favicon.ico`.
- The public menu now visibly says `V1.2 · DEMO`. Both character models reached the live “人物使用ZERO / ORACLE正式战斗模型。” state and the start button became enabled.
- Opened role communications from the menu and sent “你是谁？”. The selected mode and source both read “离线规则对话”; ARCHIVIST returned the expected local rule reply. Across that interaction, `performance.getEntriesByType('resource')` contained no `/api/` request. The page reported zero console errors and warnings.
- Closed the dialogue and clicked the actual start button. The game entered `data-screen="play"` at `play.html?npc=offline`; public production `window.__learningTest` was absent, the UI showed 4200/4200 boss shield and 120 player shield, and no `/api/` request or console error appeared.

Final-build screenshots:

- [Landing page with embedded icon, 1366 × 768](evidence-v12/pages-final-landing-1366x768.png)
- [Menu with both models ready and DEMO label, 1366 × 768](evidence-v12/pages-final-models-ready-1366x768.png)
- [Explicit offline NPC reply on the public site, 1366 × 768](evidence-v12/pages-final-public-npc-offline-1366x768.png)
- [Actual public game entry after clicking start, 1366 × 768](evidence-v12/pages-final-public-live-entry-1366x768.png)

## Local NPC routing check

- Verified: 2026-12-01 08:52–08:56 UTC (16:52–16:56 China Standard Time) at `http://127.0.0.1:8897/?npc=offline`.
- In explicit offline mode, opened communications and sent “你是谁？”. The source was “离线规则对话”, ARCHIVIST returned its rule-based reply, and the page's resource performance entries contained no `/api/` requests.
- Manually changed the selector to `auto` and sent “请用一句话介绍你自己。”. `/api/npc/status` returned 200 with `configured: true`, provider `openai`, model `qwen3-npc`; `/api/npc/chat` returned 200 with `source: model`, provider `openai`, model `qwen3-npc`, and a normal in-character rule-grounded reply. The chat request took about 24.97 seconds. Browser console errors and warnings were zero.
- Project reproduction instructions map alias `qwen3-npc` to the local `Qwen3-4B-Instruct-2507-Q4_K_M.gguf` model and llama.cpp CPU service in [LOCAL_QWEN4B_REPRODUCE.md](LOCAL_QWEN4B_REPRODUCE.md). The browser API response itself identifies the alias; it does not independently expose parameter count or weight hash.
- Local development mode exposes its development test hook, as expected. This is separate from the public production check, where the hook was absent.
- [Local model reply screenshot, 1366 × 768](evidence-v12/pages-local-npc-qwen3-model-1366x768.png)

The 404s and visible DEV label recorded under the earlier `77ca53a` run are historical findings for that deployment. They were not reproduced on final run `46611145247` / commit `36ecfb2`.
