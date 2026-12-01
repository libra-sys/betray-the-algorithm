# Public-domain combat audio samples

Nine Kenney sound effects are used by `src/game-audio.ts`. Both public source repositories identify their license as **CC0 1.0 Universal**; Kenney's official support page says assets on asset pages are public domain (CC0), may be used commercially, and do not require attribution. Attribution is retained here for traceability.

## File map, original URLs and SHA-256

| Local file | Game cue | Original file and direct source | SHA-256 of local/original bytes |
|---|---|---|---|
| `impact_metal_light_000.ogg` | `hit` — first light hit | [Impact Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/999dd1684873f8b020a3aa5b26e713da21688924/addons/kenney%20impact%20sounds/impact_metal_light_000.ogg) | `33B5E6E37C6E9D54E07BF5A89B12C76E879F40C1EA83CDD82714DF1D6F9FEC6D` |
| `impact_metal_medium_000.ogg` | `light2-hit` — second light hit | [Impact Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/999dd1684873f8b020a3aa5b26e713da21688924/addons/kenney%20impact%20sounds/impact_metal_medium_000.ogg) | `A96F879FEC0864A8938E0C745B6996A6C5679C16A234CE31A01CC995E8401003` |
| `impact_plate_medium_000.ogg` | `light3-hit` — third light hit | [Impact Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/999dd1684873f8b020a3aa5b26e713da21688924/addons/kenney%20impact%20sounds/impact_plate_medium_000.ogg) | `B670D30452983369771081319C268475EDAAAFE782BF4E8D70BD7EEF09D8823C` |
| `impact_metal_heavy_000.ogg` | `heavy-hit`, `stagger` | [Impact Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/999dd1684873f8b020a3aa5b26e713da21688924/addons/kenney%20impact%20sounds/impact_metal_heavy_000.ogg) | `E07045693E4A2B3D165C424E3DAB4C781D9FF8880A386880AC89A51315D7F831` |
| `impact_plate_heavy_000.ogg` | `guard` | [Impact Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/999dd1684873f8b020a3aa5b26e713da21688924/addons/kenney%20impact%20sounds/impact_plate_heavy_000.ogg) | `112D4F93DDCC370B410630F971C0F5D991856102DA9C76BC5C5540D388E75AAA` |
| `impact_punch_heavy_000.ogg` | `hurt` | [Impact Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/999dd1684873f8b020a3aa5b26e713da21688924/addons/kenney%20impact%20sounds/impact_punch_heavy_000.ogg) | `B33A8F14068AEC24EC69BA85E5E87FDC41228975F6A1A3E44A6E7D6FC3D9F8D8` |
| `scifi_impact_metal_000.ogg` | `parry` | [Sci-Fi Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-sci-fi-sounds-for-godot/c094967fe930c57ddb376f67c75f8aa0296690b7/addons/kenney%20sci-fi%20sounds/impact_metal_000.ogg) | `956C6612A256AA1A67A2327FFFE2454F6B1D82E4C1C2BE28FD66916335D5B1D6` |
| `scifi_force_field_000.ogg` | `proof`, `verdict` | [Sci-Fi Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-sci-fi-sounds-for-godot/c094967fe930c57ddb376f67c75f8aa0296690b7/addons/kenney%20sci-fi%20sounds/force_field_000.ogg) | `C2916F2A062C8DDD1ACA2826D134FE90847037DB31342726FFB0F9097AFE339C` |
| `scifi_explosion_crunch_000.ogg` | `ultimate-hit` | [Sci-Fi Sounds](https://raw.githubusercontent.com/Boyquotes/kenney-sci-fi-sounds-for-godot/c094967fe930c57ddb376f67c75f8aa0296690b7/addons/kenney%20sci-fi%20sounds/explosion_crunch_000.ogg) | `4B597D658D0AE101F0A030FBEEA5FC3A4292AB85F017470A8254A8E7959CBD69` |

`miss` and `dodge` retain procedural sounds: these packs had no clearly identified blade-swing or dodge-whoosh asset. If a sample is missing or fails to decode, the corresponding cue uses its existing procedural implementation.

## Sources and license

- [Kenney Impact Sounds asset page](https://kenney.nl/assets/impact-sounds) · [public source mirror](https://github.com/Boyquotes/kenney-impact-sounds-for-godot), commit `999dd1684873f8b020a3aa5b26e713da21688924`.
- [Kenney Sci-Fi Sounds asset page](https://kenney.nl/assets/sci-fi-sounds) · [public source mirror](https://github.com/Boyquotes/kenney-sci-fi-sounds-for-godot), commit `c094967fe930c57ddb376f67c75f8aa0296690b7`.
- [Kenney official license FAQ](https://kenney.nl/support) says assets on its asset pages are CC0, commercial use is allowed, and attribution is optional.
- Complete CC0 1.0 Universal legal code supplied with both repositories: [`LICENSE-Kenney-CC0.txt`](LICENSE-Kenney-CC0.txt). A copy is also in `public/licenses/kenney-audio-CC0-1.0.txt`.
- Original archives, archive hashes, download date and collection notes: `J:/app-data/betray-public-audio-20261201/SOURCES.md`.

## Processing and audition boundary

All nine OGG files in this folder are byte-for-byte copies. No trimming, resampling, editing, or re-encoding was performed. `src/game-audio.ts` resolves each OGG with a static `new URL('./assets/audio/<file>.ogg', import.meta.url).href`; `vite.config.ts` sets `assetsInlineLimit: Infinity`, and the standalone packaging step embeds these source OGG payloads in the single-file HTML. After the first user gesture, Web Audio fetches and decodes them into cached `AudioBuffer`s at the active output-context rate. Pitch variation (0.964–1.036×) happens at playback and does not alter source assets.

Chrome Web Audio decoded the downloaded files at 48 kHz: Impact Sounds durations are 0.350, 0.269, 0.165, 0.609, 0.489 and 0.649 seconds; Sci-Fi durations are 0.635, 0.954 and 0.777 seconds. Impact files are stereo; Sci-Fi files are mono. These are codec and buffer metadata, not a claim of subjective listening or mix approval. `J:/app-data/betray-public-audio-20261201/listen.html` is a local audition sheet for the sample files and the J-J-J-H cue sequence; final integrated capture still needs the game's owner to audition.
