# Open Book

[![Open Book tests](https://github.com/YuzhouTian/heritage-chinese-reader/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/YuzhouTian/heritage-chinese-reader/actions/workflows/test.yml)

Open Book is a Chrome extension for reading Simplified and Traditional Chinese on the web. Adaptive mode adds Pinyin where you need help. Hover over a character for its pronunciation and an offline English definition.

**[Download v0.4.9](https://github.com/YuzhouTian/heritage-chinese-reader/releases/download/v0.4.9/Open-Book-v0.4.9.zip)** · [Reading guide](docs/reading-guide.md) · [Roadmap](docs/development-roadmap.md)

## Install or update in Chrome

1. Extract the release ZIP to a permanent folder. For a local build, use `dist/` instead.
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`.
3. Choose a script and starting level. Open a Chinese article, click Open Book, enable the site and approve site access.

**Updating an existing installation?** Back up your progress first. Replace the files in the same extension folder, click **Reload** in Chrome and refresh your article. Moving the folder or removing the extension can lose access to local progress.

## Read and refine

- Point at a character and press **Shift+L** for Learning or **Shift+K** for Known. Adaptive adjusts hints for similarly ranked readings. Explicit choices take priority.
- In v0.4.9, choose **Refine my reading level** for a two-passage Quick calibration or a six-passage Full assessment. Compare the proposed hints with your current settings before saving. [Calibration design and test results](docs/continuous-calibration.md)
- Switch to Full Pinyin, Hover only or Off from the toolbar. Use **Private reading** to suppress checks and lookup counts. Deliberate changes still save.

Learning data stays in your browser profile. Open Book uses a bundled dictionary and has no account or analytics. Backups are unencrypted. Keep them private. Version 1 backups still import. Backups containing calibration history require v0.4.9 or later.

## Development

Use Node.js 24. From the repository root run the following commands.

```sh
npm ci
npx playwright install chromium --no-shell
npm test
```

Run `npm run build` to rebuild without testing. Run `node tests/mvp.mjs --calibration` after building for the focused Chromium check. Load only `dist/`. Copies under `results/` use test permissions.

### Automated checks

[GitHub Actions](https://github.com/YuzhouTian/heritage-chinese-reader/actions/workflows/test.yml) runs two independent jobs on pushes to `main`, pull requests and manual runs. Failed jobs retain available fixture screenshots and language reports for seven days. Live website and clipboard checks stay manual.

- **Chromium** runs the full `npm test` suite with the unpacked extension.
- **Firefox** runs `npm run test:firefox`. After installing Chromium as above, use `npx playwright install firefox` to add Firefox locally. The test exports synthetic profiles from Chromium and exercises backup validation, IndexedDB persistence, recognition and Pinyin rendering in Firefox. It loads the shared modules into a test page. Firefox add-on installation, permissions and background execution remain v0.5.0 work.

| Location | Contents |
| --- | --- |
| `src/` | TypeScript reader, learning model, background worker and React screens |
| `public/` | Extension manifest, HTML, styles and dictionary credits |
| `data/` | Compressed dictionary and frequency data for offline builds |
| `tests/` | Unit tests, browser checks and language fixtures |
| `docs/` | [Technical design](docs/technical-design.md), [UX](docs/ux-design.md), [acceptance checklist](docs/acceptance-checklist.md) and [historical reports](docs/archive/) |
| `dist/`, `results/` | Generated local build and test output, excluded from Git |

- For public-page checks, run `node tests/field.mjs`, `node tests/spot.mjs`, `node tests/speed.mjs` and `node tests/wrapping.mjs --live`. These visit public sites without signing in. The field test declines optional cookies on Rednote if prompted.
- `node tests/wiki-reading.mjs` opens a temporary Wikipedia test window. Use a regular separate Chrome profile for ongoing learning. The disposable session does not keep your progress. `node tests/run.mjs --clipboard` replaces clipboard content with a synthetic sentence.

## Frequency data

Open Book uses [Cai and Brysbaert’s SUBTLEX-CH word counts](https://doi.org/10.1371/journal.pone.0010729.s002) and the bundled CC-CEDICT dictionary. Both rankings reflect Simplified Chinese film subtitles. Traditional forms come from dictionary entries for each word, so the rankings do not measure Taiwan or Hong Kong usage independently. Subtitle dialogue can underrepresent formal writing. Band cutoffs are provisional.

Run `node rank.mjs` with Node 24 to reproduce `src/ranked.ts` offline from the two archives in `data`. To regenerate the frequency extract, pass the path to the original SUBTLEX-CH-WF file as the first argument. The published Files S1 ZIP has SHA256 `CCED9CB382914B93956A24FD06C10DE709D351FF4501AC94C9AB136004421F07`.

The generator weights each character reading by the count of its parent word. It skips unresolved positions where dictionary entries disagree on form or pronunciation. A reviewed set of frequent standalone characters supplies common readings for ambiguous entries. Other readings need at least 70% of the character’s assigned occurrences. Only the top 4,000 eligible pairs per script ship in the rankings. The source counts stay outside the extension. See [data credits and licences](public/DICTIONARY.txt).
