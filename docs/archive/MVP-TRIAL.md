# Open Book 0.3.0 · Chrome MVP trial

> Historical trial. Paths under `results/` refer to local test output excluded from Git.

Private development build on Windows. The extension uses activeTab and scripting. A new document starts Off. The site shortcut requires Apply, and Keep off blocks activation through the popup. Automatic approval review declined broad optional HTTP and HTTPS permissions and persistent registered scripts. No automatic activation was shipped. No changes were made to the readers' installed profiles.

## Public-page evidence

The 0.2.2 run (`results/field-0.2.2.json`) found readings for 112,256 of 112,276 Han characters. Taipei's homepage hover probe failed that time. A follow-up on a CNA article succeeded. The 0.3 field run (`results/field-0.3.0.json`) found readings for 112,336 of 112,356. Both counts use Han runs from document body text, including navigation. Assignment means a token supplied a reading slot. This does not test whether the pronunciation is correct or every hint is visible.

| 0.3 page group | Observed in the sampled viewport |
| --- | --- |
| Wikipedia AI, Taiwan and economics articles, Wikisource 背影, IT Home and BBC Chinese | Inline ink and hover card |
| China News, CNA, RTHK, Yicai, Sina and Xiaohongshu / Rednote | Hover card only |
| Douyin | No testable Chinese body text |

All 12 readable pages had a working hover target and no layer or spacing markers after Off. Separate article checks observed added spacing and hover at CNA, IT Home and Yicai. These are sampled controls and layouts. They do not establish that every page, link or feed works. No personal messaging, accounts, signed-in feeds or private documents were used.

The targeted probes (`results/spot-0.3.0.json`) checked one selected syllable in 3,305 occurrences of predefined common expressions across six pages. Six matches crossed segmentation boundaries. The prior scan flagged 为 in 确认为 because the substring 认为 spanned 确认 and 为. A context rule now prefers wéi after 确认. The repeat scan matched the probe readings. Repeated expressions, overlapping boundaries and tuning mean this is a regression check only. See the [language trial](LANGUAGE-TRIAL.md) for sentence-level limitations.

## Performance and layout

Activation samples (`results/speed.json`) measure from a script activation request on an already loaded article to detection of canvas ink. They include injection, worker requests and test overhead. Only the first article starts the dictionary worker cold. No browser launch or page load is included.

| Article | First Adaptive on page | Repeat Adaptive |
| --- | ---: | ---: |
| AI | 621 ms | 155, 144 ms |
| Taiwan | 482 ms | 270, 281 ms |
| Economics | 251 ms | 159, 149 ms |
| 背影 | 149 ms | 141, 143 ms |

Eight warm repeats met the provisional 300 ms goal. The long first visits still need work. The final 中国 article test verified 250 visible positions at three widths, 35 links, and original positions after Off. Full Pinyin allowed 43 horizontal shifts at 1230 pixels to make room around the infobox. The 600-paragraph scroll test detected no sticky-header ink, missing viewports or stale post-animation ink.

## Learning and recovery

Popup (`results/mvp-popup.png`) · Restore preview (`results/backup-preview.png`)

The offline Chrome suite exercised a short hover, a long uninterrupted hover, three separate checks, known and learning shortcuts, Undo with a partial count, Full Pinyin suppression, Hover only, private checks and lookup suppression, explicit private choices, Keep off, applying a stored shortcut, propagation between tabs and a paused tab. Eight simultaneous requests preserved their counts. The database persisted through restart. A second disposable profile began empty.

The suite downloaded and parsed a real backup, compared it with the profile, and rejected unsupported versions, malformed data, unknown fields and negative counts. A stale preview was rejected after progress changed. A confirmed replacement preserved site preferences when omitted. Opt-in rules restored to the second profile. The suite did not test power loss, Firefox import, storage exhaustion, or browser permission prompts. Weekly or monthly backup reminders are not implemented.

## Reader validation pending

Each reader should use a separate profile, choose an unfamiliar article they would normally abandon, use Adaptive and give a brief summary without an external translator. Note completion, missing or unwanted hints, pronunciation problems and page issues. Keep feedback separate and do not retain passages. No reader comprehension result is inferred from the automated checks. The initial bands are small hand-picked examples. They need calibration before being treated as personal estimates.

## 0.3.1 · Wikipedia recognition controls

On the public 中国 article, 0.3.0 accepted both shortcuts on 中 but dropped the hover target above the character. Alt+K over the visible Pinyin left the stored state unchanged. The update recognises the label area, uses window capture for shortcuts outside text editors and shows confirmation after a save. The card (`results/wiki-actions.png`) also has two clickable actions. Adaptive updates inline hints, while Full Pinyin and Hover only retain their respective display rules.

Run `node tests/wiki-keys.mjs` for the live regression in a disposable profile. It exercises both shortcuts directly on the character, the Pinyin target in Adaptive, and mouse travel to both buttons in all three active modes. It verifies the stored reading after each action. Keyboard layouts and shortcut interception outside Chrome can differ.
