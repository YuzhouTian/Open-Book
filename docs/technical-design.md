# Open Book · Technical design

All five planning rounds are approved. This document covers the architecture, language processing, learning and data decisions. The [development roadmap](development-roadmap.md) covers delivery and testing. Use the [UX specification](ux-design.md) for interactions, timing and visual details.

**Implementation status** — No production extension yet. Thresholds, libraries and resource sizes are starting points for testing. The [acceptance checklist](acceptance-checklist.md) tracks evidence.

## 1. Browser and page integration

### Platforms and architecture

- Build the Chrome MVP on Windows. Keep Edge compatibility in mind and prioritise Firefox after the Chrome MVP because it is the owner's everyday browser. Avoid unnecessary OS dependencies. Keep the language and learning engines reusable for future mobile work. Support two initial readers using separate installations or browser profiles.
- All reading, dictionary and learning features work locally without generative AI. Automatic reporting is a separate network feature covered below.
- Use TypeScript and separate the reader, language engine, learning engine and storage within one extension. Use lightweight browser code for annotations and a UI framework for extension screens. Reuse maintained components after checking licences for code and data separately.

### Website behaviour

- Test hybrid annotation positioning. Preserve character widths and horizontal wrapping. Allow extra vertical space in Adaptive and Full Pinyin. If a section cannot accommodate inline hints safely, offer floating pronunciation on hover there without changing the selected mode.
- Use general content rules, small site-specific fixes where needed and incremental processing of new or changed text. Avoid repeat annotation.
- Start with regular and dynamically loaded main-page text. Consider embedded pages later where permitted. Skip existing pronunciation annotations. Off removes modifications immediately without reloading or undoing site changes.

### Permissions and privacy

- Request access on first site enablement, including related subdomains where appropriate. Provide persistent site exclusions from automatic activation.
- Offer private reading per site without recording checks or lookups. Keep explicit learning changes.
- Keep external reporting off during initial development. See [reporting and consent](#reporting-and-consent) before enabling it.


### Rendering and performance

Start with a hybrid renderer. Reserve vertical space where safe and position annotations independently of character widths. Compare native HTML ruby and a separate overlay on the same test pages. Track only Open Book's own nodes and style changes. Recalculate positions on resize, zoom and text changes. Preserve the site's own updates when disabling assistance.

- Process visible content first, then nearby and remaining text. Move heavy language work to a worker. Target 300 ms for visible text on a typical article once available, measuring cold starts separately. No fixed size cap. Share expensive resources where practical while keeping tab state independent. On serious failure, undo unsafe changes and preserve the page.

Keep shared site preferences, browser grants and temporary tab state separate. A remembered preference cannot grant access. Request broader access for automatic activation only when the reader chooses it. Respect site exclusions and avoid grouping unrelated tenants on shared hosting.

## 2. Language engine

For each continuous passage, preserve the mapping to original characters while identifying words and contextual readings. Apply personal corrections before consulting recognition. Return a display syllable, an underlying reading key, confidence and dictionary alternatives for the reader interface.

### Word recognition

- Combine dictionary matches, statistical segmentation, frequency and context. Prefer natural vocabulary units, including established longer expressions. Evaluate extra models only if needed.
- Recognise idioms, useful fixed expressions, names, places and organisations. Keep individual characters actionable. Reconstruct sentences across harmless formatting while respecting paragraph and control boundaries.

### Pronunciation

- Combine word readings, contextual rules and a specialised engine. Show the best candidate with alternatives in the dictionary. Exclude uncertain assignments from automatic learning inferences and check-driven state changes. Allow deliberate choices against a selected reading.
- Save personal pronunciation corrections locally for the same expression, narrowing context where needed. Preserve them across updates until removed. Keep corrections separate from knowledge changes.
- Display natural 一 and 不 changes, conventional written third tones, contextual neutral tones and recognised combined erhua. Preserve individual character controls. Group predictable tone changes under the underlying reading. Keep distinct lexical readings separate.
- Default to Mainland Mandarin with Taiwanese alternatives where available, independent of script.

### Language resources

- Evaluate CC-CEDICT first for English definitions. Compare multiple local pronunciation engines on identical material. Verify licences for software and datasets before distribution.
- Prefer concise whole-word meanings and expandable senses. Clean formatting using deterministic rules. Supplement modern slang. Offer dictionary lookup for established letter and number slang without automatic Pinyin. Label component and character fallbacks. Start with personal pronunciation corrections and defer custom definitions.
- Process the original script directly with conversion only as fallback. Assist both scripts and Chinese in multilingual text. Avoid clearly Japanese content using language markers and context. Leave ordinary Arabic numbers untouched. Support rare characters wherever reliable data exists.

### Evaluation and updates

- Prioritise news, conversation, social media, business and economics, and messages. Test difficult examples and representative permitted passages. Establish a baseline before evaluating provisional targets of 99% overall pronunciation accuracy and 95% on ambiguous characters.
- Keep permanent automated tests for confirmed errors using artificial replacements for private examples. Bundle verified dictionaries with releases. Upgrade engines for measured improvements while preserving personal data. Include a hidden diagnostic view for word boundaries, readings, sources, confidence and hint decisions.

Evaluate [CC-CEDICT](https://cc-cedict.org/editor/editor.php?handler=Download) for meanings, [pinyin-pro](https://github.com/zh-lx/pinyin-pro) for contextual readings, and browser-compatible segmentation options including [Jieba](https://github.com/fxsjy/jieba) and [Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter). Record versions, dataset provenance, attribution and redistribution obligations before bundling any candidate.

## 3. Personalisation and learning

| Example | Recognition rule |
| --- | --- |
| 银行 and 銀行 | Share 行 + hang2 across both scripts. Track 银 and 銀 independently. |
| 银行 and 行走 | Keep 行 + hang2 separate from 行 + xing2. |
| 一个, 一天 and 第一 | Display yí, yì and yī respectively. Use 一 + yi1 for all three. |
| 经济 | A word lookup by itself never changes either character's state. |

### Estimation and reassessment

For v0.4.9, follow the [continuous calibration specification](continuous-calibration.md). It supersedes the growth and retake rules below for that milestone. Saved assessments determine the baseline across samples. Deliberate reading marks can adjust nearby active estimates without moving that baseline.

1. **Initial estimate.** Start conservatively. Use separate frequency and difficulty lists for each script, ranked by character and contextual reading. In Balanced, infer only common, dominant readings in well-supported bands. Never infer an alternate reading from a selection. Treat untested distinct forms in the other script as unassessed. Identical pairs share state.
2. **Assistance.** Vary the range of inferred knowledge around the assessment baseline. Minimal extends by two supported bands, Light by one, Balanced uses the baseline, Extra removes one, Maximum turns estimates off. Clamp at the available limits. Never hide explicit learning choices or restore hints for confirmed readings through this control. Keep baseline estimates separate from active display coverage.
3. **Growth.** Do not expand the inferred range from reading behaviour alone. Confirm individual readings immediately on explicit action. Recalculate broader estimates on assessment or a deliberate starting-level change. No time decay.
4. **Retakes.** Replace assessment evidence only for resampled readings. Preserve previous selections elsewhere, manual decisions everywhere and readings restored by three checks unless explicitly reconfirmed. Recompute the inferred range using the new sample. Record changes prospectively.

### Assessment defaults for testing

- Use two natural sentences with hand-verified reading keys and optional third sentence. Score each distinct character and underlying pronunciation once. Link repeated instances of the same pair during selection. Distinguish different readings.
- Rate initial bands by selected unique readings divided by sampled unique readings. Trial threshold of 80% with at least five distinct examples per band. Require consecutive passing bands from easiest upwards. If evidence is sparse, contradictory or within one selection of crossing the threshold, offer a third sentence targeting the uncertain band. If still unclear, use the lower supported range. Tune with both readers. A short sample cannot establish exact vocabulary size.
- Selected pairs are assessment confirmations. Unselected pairs stay assisted regardless of frequency. Skipping offers Beginner, Elementary, Intermediate, Advanced and Fluent reader levels mapped to increasing ranges of common readings, with no confirmations. Preview before practice.

### Reading rules and checks

- Resolve original character and underlying contextual pronunciation first. Manual state overrides all other sources. Apply the most recent applicable assessment decision or three-check restoration, then eligible estimates, then show help for unassessed readings. Preserve the reason for each decision.
- Adaptive and Hover only count a single uninterrupted second on the individual character, once until exit. Moving between characters starts a fresh timer. Revealing the word after 200 ms does not count. Full Pinyin and Off do not count. Cancel on tab hiding or loss of focus. Private reading suppresses automatic recording. Exclude uncertain assignments from automatic changes.
- Keep lifetime checks separate from the three-check counter. Count towards restoration only while the reading is actively estimated known. Preserve partial counts across sessions and assistance changes. Reset the restoration counter on explicit reclassification. Undo restores the previous decision and counter. Dictionary lookups alone do not affect recognition.
- Confirmed and additional estimated totals are disjoint. Label baseline estimates separately from the display setting. Chart net confirmed readings only. Never present the estimate as a literacy score.

### Validation before release

Test both scripts and readers on fresh passages. Compare which hints readers would add or remove. Check duplicates, low or inconsistent scores, skipped setup, level extremes, alternate readings, private mode, reassessment, Undo and restoration across sessions. Use the article completion and understanding test. Do not retain private passages.

## 4. Storage and privacy

### Data lifecycle

1. **Browser transfer.** Start with independent local profiles and a portable backup, no account. Transfer from Chrome to Firefox before switching daily browsers. Revisit live sync if readings are routinely updated in both. Never combine the two readers automatically.
2. **Backup and recovery.** Use a versioned, readable JSON file. Include recognition states and sources, assessment baseline, counters, progress history, corrections and general reading settings. Omit site preferences by default, with a separate opt-in for domains, exclusions and private rules. Never import browser grants, reporting consent or temporary tab state. Explain that the file is unencrypted and may contain personal vocabulary. Offer a monthly reminder after changes, dismissible and optional. Validate before writing, preview counts and date, offer export of current data and require confirmation for replacement. Preserve local site settings if excluded. Never silently merge or overwrite newer changes.
3. **History.** Keep daily totals per reading for deliberate checks, lifetime counts, separate restoration counters and daily net confirmed totals. Store dictionary lookup counts separately by day without a list of queried phrases. Avoid exact timestamps, page text, URLs or source sites in progress. Private sites record only explicit changes and their necessary effects. Keep history locally until cleared. Allow clearing activity history without losing recognition, corrections or pending restoration counters. Restart charts from current totals. Offer a separate confirmed full reset.

### Reporting and consent

Limit analytics to coarse totals for extension controls and errors to predefined codes, extension version and browser family. Separate opt-outs during setup and in settings. Honour browser consent choices and require affirmative permission where applicable. No page data, readings, lookup terms, domains, identifiers, raw errors or private-site events. Suppress reporting until configured and verified. Review receiving service metadata, log retention and deletion before describing reports as anonymous.

### Engineering and tests

Use separate confirmed actions to clear activity history, reset the learning profile while retaining preferences, or reset everything locally. Offer export before resetting. Notify open tabs when recognition changes while preserving independent tab pauses.

Use an extension-owned IndexedDB database for learning records and small extension-local preferences. Use calendar dates in the reader's local time when recording daily totals. Keep historical dates stable. Apply related learning updates together. Version stored data and test upgrades on disposable profiles. Verify interrupted imports, invalid files, unsupported versions, round-trip restoration across browsers, overlapping edits in two tabs, separate readers, private sites, revoked consent and offline use. Inspect stored records, exports and network requests for unintended content.

When approved for wider testing, default analytics and automatic error reporting on only where permitted. Offer independent opt-outs and obtain affirmative consent wherever required. Check [Chrome disclosure guidance](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) and [Firefox add-on policies](https://extensionworkshop.com/documentation/publish/add-on-policies/) again before distribution.
