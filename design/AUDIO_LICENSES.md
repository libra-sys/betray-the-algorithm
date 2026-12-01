# Soundtrack and sound-effect rights / v1.2 audio pass

## Current audio contents

The original five-scene soundtrack and unmapped cues in `src/game-audio.ts` remain project-authored procedural synthesis. Nine short combat and science-fiction impacts are real CC0 sound samples from Kenney's Impact Sounds and Sci-Fi Sounds collections. No commercial-game audio is used; there are no voices.

| Game cue | Sample | Intended role |
|---|---|---|
| `hit` / `light2-hit` / `light3-hit` | Kenney metal light / metal medium / plate medium | Three distinct contacts in the light combo |
| `heavy-hit` / `stagger` | Kenney metal heavy | Heavy strike and stagger |
| `guard` | Kenney plate heavy | Armor/block contact |
| `parry` | Kenney Sci-Fi metal impact | Deflection/clash |
| `hurt` | Kenney punch heavy | Player damage impact |
| `proof` / `verdict` | Kenney force field | Evidence and authorization feedback |
| `ultimate-hit` | Kenney explosion crunch | Finisher/core impact |
| `miss` / `dodge` | Project procedural synthesis | No clearly named sword-swing or dodge-whoosh file was found in the selected packs. |

`GameAudio` resolves the OGG files through static `new URL('./assets/audio/<file>.ogg', import.meta.url).href` references. The standalone build embeds these URLs as OGG data URLs. After the first user-gesture unlock, GameAudio fetches that data and decodes each sample once per AudioContext, then plays it through the existing SFX bus, limiter, capture stream, pause behavior, cue cooldown, voice cap, and music duck. If a fetch/decode fails or a cue has no sample, that cue keeps its existing procedural fallback. Slight playback-rate variance is runtime-only. The three light combo contacts remain separate.

## Third-party source and license

- Kenney [Impact Sounds](https://kenney.nl/assets/impact-sounds), public mirror `https://github.com/Boyquotes/kenney-impact-sounds-for-godot`, pinned commit `999dd1684873f8b020a3aa5b26e713da21688924`.
- Kenney [Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds), public mirror `https://github.com/Boyquotes/kenney-sci-fi-sounds-for-godot`, pinned commit `c094967fe930c57ddb376f67c75f8aa0296690b7`.
- Kenney's official [license FAQ](https://kenney.nl/support) states asset-page game assets are CC0/public domain, commercial use is allowed, and attribution is optional.
- Both mirrors include CC0 1.0 Universal; GitHub repository metadata also reports `cc0-1.0`. The complete supplied legal text is retained at `src/assets/audio/LICENSE-Kenney-CC0.txt` and `public/licenses/kenney-audio-CC0-1.0.txt`.
- Per-file direct source URLs, original SHA-256 values, pack archive hashes, and decoded file metadata are documented in `src/assets/audio/README.md` and the acquisition report `J:/app-data/betray-public-audio-20261201/SOURCES.md`.

## File treatment

The nine OGG files are byte-identical to the downloaded versions. No trimming, resampling, editing, or re-encoding was performed. Vite's `assetsInlineLimit: Infinity` lets the standalone packaging step embed the statically resolved OGG URLs in the single-file build. Chrome Web Audio metadata decoding reported 48 kHz source buffers; actual playback decodes to the current AudioContext rate. Source bytes are never altered by playback-rate variation.

## Validation and remaining acceptance

- Candidate file SHA-256 values match direct downloads from the pinned raw GitHub commit URLs.
- Chrome Web Audio successfully decoded all nine downloaded files at 48 kHz; filenames, duration, channel count and peak/RMS metadata are recorded in the acquisition report. This does not claim human audition.
- `J:/app-data/betray-public-audio-20261201/listen.html` plays each candidate, a J-J-J-H sequence, and a guard/parry/hurt/finisher sequence using the planned playback gains.
- The final integrated mix still needs owner listening on the frozen build, with speakers/headphones and the production capture path. Web Audio decode success, limiter behavior, and a local audition page do not establish subjective quality or final recording acceptance.

## Mixing implementation

Master, Music, SFX, and UI buses remain in place. Samples route only to SFX, preserving volume controls, limiter, pause via AudioContext suspend, and the existing ducking schedule for impact events. Existing synthetic score remains unchanged. `syncGameAudio` remains read-only and continues to deduplicate game events without changing gameplay.
