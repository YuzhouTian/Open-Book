# Heritage Chinese Reading Companion

**21 December 2026 · Product discovery · No extension code yet**

**Resume with onboarding.** The reading experience and dictionary decisions are agreed. Ask one interactive question at a time, wait for the answer and explain technical choices in plain English. Start by comparing selecting familiar characters with selecting unfamiliar ones in a short passage.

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
| Activate the extension | Support manual, automatic and remembered per-site activation. Per-site is the proposed default. |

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

Explicit choices take priority over estimates. A passing mouse movement should not count as a check. A dictionary lookup may indicate a vocabulary gap even when both characters are readable. The check threshold, time window and way to reverse an older known decision remain open.

## Next session — onboarding and progress

1. **Initial assessment.** Aim for under two minutes and keep it under five. The original idea is one or two sentences where readers highlight characters they can pronounce in context. Explore a skip option and whether extra examples are useful.
2. **Estimate starting coverage.** Try sampling different character frequency bands. A short sample can suggest a starting level but cannot establish an exact count. Decide how users preview and adjust the result.
3. **Refine while reading.** Define an intentional check, how many checks restore Pinyin, and how to undo or reset a decision. Test incidental hovers and repeated checks of confirmed characters.
4. **Measure progress.** Prioritise recognised characters and frequently checked characters. Separate confirmed knowledge from estimates. Decide how to count a single character with multiple readings without inflating the total.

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
- Full Pinyin, hover-only display, adjustable typography and additional statistics are ideas to test. The technology stack is open. Git, GitHub CLI, Node.js and npm were detected on Windows. VS Code is optional.

Keep this checkpoint current as decisions change. Split out detailed specifications as the project grows.
