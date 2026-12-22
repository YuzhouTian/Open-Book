# Open Book 0.2 · Trial report

> Historical trial. Paths under `results/` refer to local test output excluded from Git.

## Version 0.2.2 · Pronunciation and segmentation

The worker compares dictionary segmentations across each Chinese run with dynamic programming. It uses the local Chinese word boundaries from Intl.Segmenter as a preference. Dictionary entries can span more than one proposed unit. Context rules rank readings such as 得 in 我得去医院 versus 你说得对, and 地 in 慢慢地走. The city and mayor cases include 台北市長 and 南京市長江大橋. These rules are heuristics, and Intl boundaries can vary with browser or Node versions.

Each dictionary result (`results/dictionary.png`) now combines senses under a single reading and separates usage notes and classifiers. Where available, the result shows alternative forms and regional pronunciations. An exact entry takes precedence. Missing phrases (`results/phrase.png`) composed of Chinese text are split into labelled parts with an expandable list of alternate readings. Unknowns remain visible. Mixed Latin/number strings still require exact dictionary matches. Hover receives a compact preview. Only the popup requests the full lookup.

### Matched comparisons with 0.2.1

All examples were written for this trial and have manually chosen readings and boundaries. The 30 development examples were used during implementation. The next two sets were scored before correcting their observed errors. Each of those scores describes the build at that point. They are separate checks, with some related constructions, and do not establish real-world accuracy. Both versions assigned readings to every character in the sets. Unassigned positions would count as errors. Ambiguity is based on multiple distinct single-character dictionary readings.

| Sample | Readings matched, old → first pass | Ambiguous matched, old → first pass | Boundary differences, old → first pass |
| --- | --- | --- | --- |
| 30 new short sentences (`results/quality-first-pass.json`) | 196 → 197 of 198 | 48 → 49 of 50 | 8 → 8 of 168 |
| 15 longer sentences (`results/quality-longer-first-pass.json`) | 188 → 192 of 194 | 45 → 48 of 50 | 12 → 7 of 179 |

The first short check missed 台北市長. The longer check missed 上 in 会议上 and differed on the tone of 個 in 下個月. The revised build fixes the mayor boundary and the usual standalone shàng while keeping 上声 as shǎng shēng. It retains CC-CEDICT's full gè in 下個月 where the sample uses neutral ge. Some boundaries depend on how the reader prefers to look up phrases, such as 有空 versus 有 空.

The final repeat runs are development (`results/quality-development.json`), short (`results/quality-holdout.json`) and longer (`results/quality-longer.json`). These are regression results after tuning. Offline browser checks cover alternate readings, expanded senses, Taiwanese pronunciation, script variants, contextual phrase search and hover across formatting. The prior language trial below describes the earlier engine.

## Wikipedia inline priority in 0.2.1

The reader prioritised visible Pinyin over exact line breaks. Hybrid now keeps extra line spacing in eligible Wikipedia prose when it rewraps around floats. Tables, infoboxes and constrained controls remain hover-only. Other MediaWiki sites retain the earlier guard.

On the live [中国 article](https://zh.wikipedia.org/wiki/中国), the 250-character test paragraph showed ink above all 250 character positions at 980 (`results/wiki-inline-980.png`), 1230 (`results/wiki-inline-1230.png`) and 1440 (`results/wiki-inline-1440.png`) CSS pixels. The 1230-pixel layout moved 43 characters horizontally. All 35 links, the markup and the column width were preserved. Off restored all measured positions and the original paragraph height. The pixel check measures placement, not pronunciation accuracy.

## Previous Wikipedia wrapping behaviour in 0.2.0

A float can end halfway through an expanded paragraph. Later lines then have more space and rewrap. Hybrid now compares the horizontal positions and widths of text fragments around newly spaced MediaWiki blocks. When spacing changes those fragments, it rolls back the affected spacing and offers hover. Earlier spacing can also be withdrawn when it pushes a later paragraph past the same float. The guard checks nearby paragraphs and blockquotes. Distant content, late-loading assets, and unrelated page structures still need broader testing.

The synthetic float initially moved 125 of 192 Han characters. After the change none moved, and the unaffected paragraph kept its extra spacing. On the live 中国 article, Hybrid and Off preserved the x positions of all 250 measured Han characters at 980, 1230 and 1440 CSS pixels. The sampled region used hover only at 1230 and 1440. No change to the user's installed Chrome profile was needed.

## What the language trial does

CC-CEDICT provides 125,610 entries with both scripts indexed. The local worker tries longest matching words, applies a small set of segmentation and reading rules, and falls back to characters. It marks tones, combines recognised erhua, handles common 一 and 不 changes and leaves written third tones intact. Unknown text stays unannotated. Page hints cover Han runs only. Popup search accepts exact mixed and numeric headwords too.

The English hover card (`results/word.png`) appears after 200 ms. It distinguishes word and character matches. The popup (`results/dictionary.png`) shows more senses and pronunciations. Offline testing used a Chrome context with networking disabled. Both 银行 and 銀行 returned the bank sense, 行 returned multiple readings, and a bold boundary within 銀行 preserved the word. Separate assertions cover mixed text, unknown characters, United Nations, Peking University, regional vocabulary, the Taiwanese pronunciation note in 垃圾 and character fallback.

## First-pass evidence

Open Book first matched 140 of 146 readings on 20 development examples. After changes, a separate 20-example set produced the following first-pass results (`results/language-first-evaluation.json`). These are small synthetic examples with manually chosen reference readings and word breaks. Neither set is a representative accuracy study or independently reviewed. A neutral tone or word boundary can have other reasonable interpretations.

| Measure | Open Book | pinyin-pro 3.29.5 |
| --- | ---: | ---: |
| Assigned readings | 140/140 | 140/140 |
| Matched reference | 137/140 (97.9%) | 131/140 (93.6%) |
| Matched on characters with multiple dictionary readings | 45/47 (95.7%) | 41/47 (87.2%) |
| Extra / missed boundaries across 120 possible gaps | 1 / 3 | 41 / 0 |

The ambiguity subset includes all positions whose single-character lookup has more than one distinct reading. It misses some word-level ambiguities. Unresolved readings count as errors. The comparison uses pinyin-pro's segment output, which often returns single characters and serves a different purpose from dictionary word segmentation.

Open Book initially missed the neutral tone in 這個地方, the reading of 读 in 读大学, and sentence-final 吧. The revised defaults and context rule pass those same examples. The updated regression report (`results/language.json`) includes the remaining word-boundary differences. Do not use the corrected run to estimate accuracy on unseen text.

## Licences and limits

The packaged CC-CEDICT v1 snapshot is published by [MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The archive header, checksum, changes and attribution are described in [DICTIONARY.txt](../../public/DICTIONARY.txt). React, React DOM and Scheduler licence notices accompany the build. pinyin-pro's installed code licence is MIT. Its separate data provenance has not been verified for redistribution. It is a development comparison only.

This is a language trial. Pronunciations can be wrong for novel names, ambiguous phrases, regional forms, slang and neutral tones. Taiwan notes appear where provided, sometimes with numbered tones. The popup uses exact matches. Recognition does not cross every formatting structure. Hover uses a short list of senses. Douyin has not returned testable Han text. No personal learning, corrections, automatic progress or public release is included.


