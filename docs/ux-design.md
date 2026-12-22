# Open Book · UX specification

**Status** — The reader tried Prototype 4 and approved its reading experience. The open-book icon is selected. Open Book is the working name and replaces Margin in the mockups. The [technical design](technical-design.md) and [development roadmap](development-roadmap.md) are approved. Real website compatibility remains untested.

This document records the decisions from both design reviews. Use the latest choices below when an earlier prototype differs. The [project overview](../README.md) covers the audience, release scope and next steps.

## 1. Reading on an existing website

Keep the reader in the original Chinese. Preserve the site's font, character size, widths, links, selection, copying and controls. Annotate headings, main content, comments and messages. Leave navigation, ads, editable fields and site controls alone. Support Simplified and Traditional Chinese with tone-marked Pinyin. No Zhuyin in the first release.

### Four modes

| Mode | What the reader sees | Deliberate checks |
| --- | --- | --- |
| Adaptive · default | Hints only for readings that need help. Familiar characters remain clues. | Count |
| Full Pinyin | Pronunciation for every eligible character. | Ignore |
| Hover only | Original spacing. A small floating label appears above the hovered word. Each syllable remains clickable. | Count |
| Off | Restore the page and suspend assistance and lookup tracking on this tab. | Ignore |

Switching modes preserves knowledge. Only an intentional learning action changes a reading in Full Pinyin. In that mode the hint stays visible because all readings are shown.

**Crowded pages** — The reader selects Hover only from the four modes. There is no automatic page classification, separate compatibility switch or shortcut. Adaptive and Full Pinyin can make paragraphs taller. Never widen characters to fit annotations. When the last hint on a line disappears, keep the space so the reader's place stays still.

### Appearance and timing

| Setting | Decision |
| --- | --- |
| Resting Pinyin | Fixed 10 px, 100% opacity, neutral grey, above the characters. Same rules for headings. No tone colours. |
| Customisation | Size, colour, opacity and position above or below. |
| Long syllables | Shrink only colliding syllables. At a readable minimum use a floating label for that word. This local exception never switches the site mode. |
| Pointer enters | Immediately give the whole word a soft background. After 200 ms reveal the whole pronunciation, equally dark on all syllables, at the same size. |
| Pointer leaves | Allow 150 ms to reach the label or recover from a slip. Clear the previous word immediately when entering another word. |
| Pointer over Pinyin | Keep the pointer unchanged. Explain the click actions once during setup. No persistent prompts. |
| Intentional check | After one continuous second over a character, count one check for that character and its contextual reading. The 200 ms reveal alone never counts. |
| Undo | Brief bottom-centre message with an Undo action. Prototype 4 used four seconds. |

Click a visible learning hint to mark that reading known. In Adaptive, hide it immediately under the pointer and at matching occurrences. Keep the highlight and allow the reading to reappear on the next hover. Click a temporarily revealed familiar syllable to restore assistance. Keep both actions available in Hover only. Undo restores the prior state, including an estimate where applicable.

Ordinary clicks on Chinese text open the dictionary. Links retain normal navigation. Hover a link for Pinyin and use **Alt + click** for its dictionary. Preserve ordinary text selection. Defer manual phrase lookup.

## 2. Dictionary

Open a compact popover just below the selected word. Flip above when space is limited. Follow the word during scrolling and close when it leaves the viewport. Clicking outside or pressing Escape dismisses the entry. Clicking another word replaces it. Ordinary pointer movement can still reveal other words without dismissing the entry.

Example with 火 known and 车 learning, shown at roughly the 324 px width used in the prototype.

~~~text
   huǒ   chē                    ×
    火    车
   train
   ───────────────────────────────
   火  huǒ       Mark as learning
   车  chē       Mark known
   + Character meanings
~~~

- Align each Pinyin syllable above its character. Show the most relevant English translation alone initially. Earlier designs also showed a definition.
- Expand alternatives for additional senses or pronunciations when available. Show only the script being read. No grammar labels, example sentences or copy button.
- Keep one action per character visible beneath the translation. Show the action only. A click changes the button in place and leaves the entry open.
- Expand character meanings in a separate section below the controls so the buttons stay put. Start collapsed for every new entry. For 火车 show 火 “fire” and 车 “vehicle”. Translate the compound independently.
- If a word cannot be identified, fall back to the individual character. Validate this with a real dictionary.

## 3. Personalisation

The unit of recognition is **one written character paired with one pronunciation**. Determine the word and reading before looking up knowledge. Share a reading across scripts only when the written character and pronunciation match. A word lookup can indicate a vocabulary gap even if both characters are familiar. Track lookups separately from pronunciation checks.

| State | Adaptive hint | Response to checks |
| --- | --- | --- |
| Confirmed known | Hidden | Record checks. Never override an explicit choice automatically. |
| Estimated known | Hidden | After three separate deliberate checks, quietly move to learning and restore the hint. |
| Learning | Visible | Keep showing until the reader marks it known. |
| Unassessed outside estimate | Visible | Exposure alone never confirms recognition. |

Checks accumulate across sessions. Count the hovered character even though the whole word is revealed. Keep lifetime counts separate from the count used to restore hints. Count once per uninterrupted hover, require leaving and returning for another check, and reset the restoration counter on a manual change. Test accidental long hovers and movement between characters.

The global assistance levels are **Minimal · Light · Balanced · Extra · Maximum**. They adjust estimates and preserve individual decisions. No prompts to declare mastery, flashcards or streaks. Balanced uses the assessed range. Light and Minimal extend it by one and two bands respectively. Extra reduces it by one band and Maximum ignores estimates. Keep baseline progress totals unchanged.

## 4. Toolbar, identity and settings

Use a minimal English interface, jade accents and an open-book symbol. Colour the toolbar icon when active and grey it when inactive. Follow the browser appearance by default with manual Light and Dark choices.

**Activation** determines when assistance starts. Support automatic, manual and remembered per-site activation. Remember by site is the default. **Mode** determines the assistance shown on the active page. Remember the last enabled mode across a website and its subdomains. Off pauses the current tab without overwriting that preference. Other websites keep their own choices.

The compact popup has the site and its enable control, four visible mode buttons in a two-by-two grid, the five assistance levels, Pinyin size controls, then Progress and Settings links. Keep statistics on the dashboard. No dedicated mode keyboard shortcuts.

The full extension page uses a sidebar.

| Destination | Contents |
| --- | --- |
| Progress | Recognition totals, history and frequently checked readings |
| My readings | Search by character or Pinyin, filter by known, estimated or learning, edit individually or in bulk |
| Reading settings | Live sample, assistance level, Pinyin size, colour, opacity and position |
| General settings | Appearance, activation, script, retake assessment, export, import and confirmed reset |

## 5. First use and reassessment

The [v0.4.9 calibration flow](continuous-calibration.md#reader-experience) extends this first-use flow. Returning readers can refine their level with a fresh quick or full check, compare hints before saving, or reset assessment evidence separately.

Open a dedicated browser tab on installation. Aim for setup under two minutes and assessment under five. Leave typography and activation at their defaults initially.

1. **Welcome.** Select Simplified or Traditional.
2. **Assessment.** Show two natural sentences without Pinyin. Click characters that can be pronounced confidently in context. A soft background and darker text show selection. Click again to deselect. Offer a third sentence only for an uncertain estimate. Allow skipping to a rough proficiency level.
3. **Preview.** Apply the starting estimate immediately and show a personalised paragraph. Avoid claiming a precise literacy score.
4. **Practice.** Teach Adaptive through hover, dictionary, marking and Undo. Show how to restore a familiar hint. Include a short before-and-after demonstration of switching to Hover only on a crowded page. Avoid a full tour of modes. Start reading.

Illustrative assessment text from discovery, pending validation in both scripts.

- 我今天和朋友一起去吃饭。
- 随着经济的发展，人们的生活水平不断提高。
- Optional harder sample — 政府正在采取措施缓解房地产市场面临的压力。

Treat selected readings as confirmed from assessment. Give sampled but unselected readings help even if common. Estimate unsampled knowledge using frequency and difficulty bands. Do not infer another reading of a selected character. Retaking updates estimates while preserving manual decisions. Validate frequency data, sample difficulty, duplicate handling, selection thresholds, skip defaults and reassessment rules with both initial readers.

## 6. Progress and personal data

- Show **confirmed readings** and **additional estimated readings** separately and prominently. Keep them mutually exclusive. Expand the confirmed count to distinguish assessment selections from readings confirmed during reading.
- Use a shaded area chart of confirmed recognition. Default to 30 days, with 7 days and all time available. Show net confirmed totals at each date, including decreases. Establish an assessment baseline. Changing assistance must never inflate the confirmed total.
- Rank deliberate checks in a table with character, Pinyin, count and status. Include confirmed readings. Selecting a reading opens its dictionary information, recognition controls and check history. Do not add reading time, session totals, exposure counts or hint-coverage charts.
- Support export, import and reset with confirmation. Prototype 4 used a text copy for testing. Use a validated, versioned JSON backup, preview before replacing the profile and offer a backup of existing data. Group progress by local calendar day. See [storage and privacy](technical-design.md#4-storage-and-privacy) for recovery and reset rules.
- Prefer local processing. Keep only the data required for progress and preferences. Separate website preferences from learning history. Avoid retaining source articles, message text or page URLs in progress records.

## 7. Prototype record

| Iteration | What changed |
| --- | --- |
| 1 | Connected sample reading, dictionary, popup, setup and progress views. Explored subtle annotations. |
| 2 | Refined hover timing, immediate hiding, Undo, stable spacing and dictionary actions. |
| 3 | Added a crowded layout, revised onboarding, sidebar and dashboard. Reader preferred manual control over the crowded-page fallback. |
| 4 | Tested news, social feed, messages and a busy portal. Introduced remembered modes, fixed 10 px grey Pinyin at full opacity, floating labels, aligned dictionary, bulk editing and icon options. Reader approved the reading experience and chose the open book over character and tone-mark concepts. |

The browser shell, site names, vocabulary, activity history and data controls were simulated. The prototype used an 8 px minimum for fitting syllables and a four-second Undo. Validate both before treating them as release constants. The open-book concept is selected. The final icon artwork and permanent name remain open.
