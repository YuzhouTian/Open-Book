# Heritage Chinese Reading Companion

**21 December 2026 · Feature discovery complete · No extension code yet**

**Resume with UX and interface prototyping.** All six feature modules have agreed requirements. Ask one interactive question at a time, wait for the answer and explain technical choices in plain English. Use the proposed MVP scope below as the starting point. The implementation technology and detailed layout are still open.

## Why build this?

A heritage Mandarin speaker can follow a family conversation yet abandon an article after several trips to a translator. Full English translation removes much of the opportunity to practise recognising characters. Our aim is to keep the reader in the original Chinese text and gradually reduce the help they need.

The initial reader is confident with conversational Mandarin and Pinyin, has elementary literacy and finds character recognition the biggest obstacle. Formal vocabulary can also be unfamiliar. The reader estimates that Pinyin alone resolves about 70% of difficulties. Test that estimate with real reading sessions.

Start with desktop news and web content. Messages, Douyin and Xiaohongshu motivate the broader vision. Native iPhone apps and text inside images or video require separate exploration. Begin with personal use and consider a wider release for heritage speakers later. Prefer everyday reading over compulsory study or flashcards.

**First success test** — Can the reader comfortably finish an article they would otherwise abandon without opening a separate translator? Longer term, compare independent recognition and reliance on hints across passages of similar difficulty.

## Agreed reading experience

| Action or setting | Expected result |
| --- | --- |
| Read a page | Show tone-marked Pinyin above unfamiliar characters only. Leave familiar characters available as clues. |
| Hover over a word | Highlight the word and reveal its full pronunciation temporarily. |
| Click ordinary Chinese text | Open a compact dictionary at the word. Existing links must still navigate normally. |
| Open an entry | Show the word, Pinyin, English translation and short definition. Expand to see individual character meanings. |
| Click visible Pinyin or use the dictionary | Mark the character and pronunciation as known. Hide the hint for matching occurrences and remember the decision. Allow undo. |
| Read either script | Support Simplified and Traditional text with Pinyin for both. Zhuyin is outside current scope. |
| Activate the extension | Support manual, automatic and remembered per-site activation. Per-site is the agreed default. |

### Examples to test

- In 经济, if 经 is familiar and 济 is unfamiliar, only 济 gets **jì**. Hovering either character reveals **jīng jì**. Marking 济 known removes its hint. Undo restores it.
- Knowing 行 as **háng** in 银行 must leave **xíng** in 行走 independent. Check the same behaviour for 长 in 长期 and 增长.
- Clicking 火车 shows **huǒ chē**, “train” and a brief definition. Expanding reveals 火 (fire) and 车 (vehicle). Avoid inferring a compound’s meaning solely from its parts.
- Test 經濟 alongside 经济. Decide whether knowledge should carry across scripts before combining their histories.

## Personalisation rules

Track each character together with its pronunciation. Resolve the reading from the surrounding word before deciding whether to display a hint. Keep word lookups separate from character recognition.

| State | Default hint | Response to repeated deliberate pronunciation checks |
| --- | --- | --- |
| Confirmed known | Hidden | Record checks. Never automatically override the reader. |
| Assumed known from assessment | Hidden | Automatically restore the hint after repeated checks. |
| Learning | Visible | Keep helping until the reader marks it known. |
| Unassessed outside the estimate | Visible | Exposure alone cannot confirm recognition. |

Explicit choices take priority over estimates. A passing mouse movement should not count as a check. A dictionary lookup may indicate a vocabulary gap even when both characters are readable. The following continuous personalisation rules are agreed:

- Count a deliberate pronunciation check when a reader hovers over a character for at least one second. Attribute it to the hovered character and its contextual pronunciation, even though the whole word’s Pinyin is revealed.
- After three separate deliberate checks of an assumed-known character-pronunciation pair, restore its Pinyin automatically and change it to learning. Checks accumulate regardless of when they occurred.
- Record checks of confirmed-known pairs without automatically changing their status.
- A reader can restore Pinyin for a confirmed-known reading through either a Mark as learning option in the dictionary or by clicking its temporarily revealed Pinyin. Keep the option to mark it known again.
- Provide a global more/less Pinyin slider that adjusts the estimated knowledge profile while preserving individual decisions. Explicit choices take priority.

Proposed implementation detail: count only once per uninterrupted hover, require leaving and returning to count again, and keep lifetime check history separate from the counter used for automatic changes. Reset the latter when changing an individual knowledge state so previous checks do not immediately reverse a fresh choice. Test accidental long hovers, movement within a word, and slider changes. The exact slider scale and counter semantics remain to be validated.

## Agreed onboarding experience

Aim for under two minutes and keep the assessment under five.

1. Present two short Chinese sentences without Pinyin. Ask the reader to tap characters they can confidently pronounce in context. Tap again to deselect. Provide an optional additional sentence only when the initial sample leaves the estimate unclear.
2. Use a mix of character frequency and difficulty levels to estimate starting coverage. Apply the estimate immediately so the reader can begin reading. Refine it during ordinary use.
3. Allow readers to skip the assessment and select a rough proficiency level instead. Use this to initialise estimated coverage.
4. Use the selected script (Simplified or Traditional) for the assessment and Pinyin for both.

### Proposed estimation behaviour (to validate)

Record selected character-pronunciation pairs as explicitly known. For sampled but unselected pairs, show assistance even if their frequency would otherwise place them inside the assumed-known range. Avoid inferring knowledge of other pronunciations of a selected character. Estimate unsampled knowledge using frequency bands rather than claiming an exact character count. The short sample is a starting estimate, and should be described as such.

Illustrative sentences, not the final validated assessment:

- 我今天和朋友一起去吃饭。
- 随着经济的发展，人们的生活水平不断提高。
- Optional harder sample: 政府正在采取措施缓解房地产市场面临的压力。

The frequency dataset, band boundaries, selection of sentences, estimate formula, conditions for the optional sample and proficiency-level defaults remain open. Test with both initial readers. Account for context clues, duplicated characters and uneven knowledge across frequency bands.

## Agreed progress tracking

Provide a lightweight dashboard supporting passive learning.

- Show two separate recognition statistics: confirmed-known character-pronunciation pairs and estimated known readings. Clearly label the estimated quantity as an estimate.
- Count each character-pronunciation pair independently. For example, knowing 行 as háng and xíng contributes two recognised readings. Label the statistic as readings or character-pronunciation pairs to avoid confusing it with a unique-character count.
- Show a ranked list of frequently checked character-pronunciation pairs with check counts and filters for the last 7 days, last 30 days and all time. Include deliberate checks of confirmed-known readings even though those checks do not trigger a change of state.
- Display a simple chart of confirmed recognition over time. A chart of the proportion of text requiring Pinyin is outside the agreed initial dashboard.

Proposed metric semantics (to validate): show mutually exclusive confirmed and assumed-known counts to avoid double-counting. The history chart should reflect the net count of currently confirmed readings as of each date, including reductions where a reader marks a previously confirmed reading as learning. Keep timestamped check and knowledge-state history locally, with no need to retain the source article, page URL or message text. An initial assessment establishes a baseline; slider changes affect the estimate without inflating confirmed recognition. Decide exact time bucket, timezone, chart date range and data reset/export behaviour during technical planning.

## Agreed settings and navigation

- Provide four reading modes in the toolbar menu: Adaptive (default), Full Pinyin, Hover only, and Off.
- Support Pinyin size, colour, opacity and position (above or below characters) in the first version. Start with Pinyin above the text. Precise default styling and layout to validate in the prototype.
- Support automatic, manual and remembered website-specific activation. Website-specific activation is the default for new users.
- Use a small toolbar popup for quick controls, with a link to a full extension page for the progress dashboard, detailed settings and knowledge adjustments.
- Retain the global more/less Pinyin slider and preserve individual recognition choices when it is adjusted.

Proposed interaction details (validate in the prototype): distinguish activation from display mode; use the popup for current site state, mode and a shortcut to the full page; keep typography and profile controls in settings. In Full and Hover-only modes, temporary display choices should not overwrite stored knowledge. Off should restore the page and stop extension lookup tracking for that page. Decide whether deliberate checks in Full mode should be counted separately, since Pinyin is already visible.

## Proposed MVP scope and milestone gates

The first target is a personal-use desktop browser extension that lets a heritage Mandarin speaker finish an article without opening a separate translator. All six agreed feature modules are in scope for the first complete personal-use release. Develop in increments so the reading loop can be tested early.

| Priority | Capability | Acceptance check |
| --- | --- | --- |
| Core prototype | Contextual Pinyin, character-level selective annotations, full-word hover, dictionary with expandable character meanings | Read a representative sample without leaving the page; check partial words and polyphonic characters. |
| Core prototype | Simplified and Traditional text, appearance controls, four reading modes | Both scripts work; typography stays legible and mode changes preserve personal knowledge. |
| Personalisation | Persistent character-pronunciation states, mark/undo, three deliberate checks, global slider | Reload and confirm state survives; assumed-known and confirmed-known behaviour remains distinct. |
| Extension integration | Toolbar popup, automatic/manual/per-site activation and full extension page | Activate a supported site and preserve links and text selection; disable and restore original page. |
| Complete first version | Short assessment, optional extra sentence, skip with proficiency level | A new user completes onboarding in under five minutes, ideally two, and can immediately read. |
| Complete first version | Confirmed and estimated readings, frequent checks with filters, recognition history chart | Dashboard reflects recorded decisions without retaining page text. |

Later: audio, selected-sentence translation, iPhone workflows, screenshot or image/video text recognition, public distribution and richer learning tools. No mandatory flashcards, streaks or full-page English translation.

## Next session — UX and interface design

Start with a prototype of a sample Chinese article, selective Pinyin, hover/dictionary interactions and the toolbar popup. Then explore onboarding and dashboard/settings pages. Review actual typography, hover behaviour and layout before choosing the technical stack. Keep the prototype distinct from a production browser integration.

## Proposed build sequence

1. Prototype the reading experience with sample news, everyday text and Traditional Chinese. Compare annotation density and legibility.
2. Add persistent knowledge, marking and undo. Verify pronunciation-specific behaviour across sessions.
3. Integrate into the desktop browser. Test activation, links, copying, changing feeds and restoring the original page.
4. Add onboarding and progress views, then run the article completion test.
5. Revisit audio and selected-sentence translation later. Explore iPhone access and public distribution separately.

## Engineering questions for later

- How reliably can we identify word boundaries, names and context-dependent pronunciations? Try mixed Chinese, English and numbers. Check dictionary quality, regional readings and redistribution licences.
- Can long syllables fit above characters without moving text on hover? Preserve selection, copying, dark mode, editable fields and website controls.
- Prefer local processing and minimal stored data. Avoid retaining private messages or page text for progress tracking. Decide on export, reset and browser permissions.
- The agreed reading modes and appearance settings need prototype testing. Additional statistics are optional. The technology stack is open. Git, GitHub CLI, Node.js and npm were detected on Windows. VS Code is optional.

Keep this checkpoint current as decisions change. Split out detailed specifications as the project grows.
