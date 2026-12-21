# Open Book · Acceptance checklist

Use the [UX specification](ux-design.md) as the expected behaviour. The reader approved the simulated reading experience. All checks below remain open for a real desktop extension.

## First milestone · Can I finish the article?

Choose an unfamiliar article the reader would normally abandon. Attempt it with Adaptive enabled. Record whether the reader finishes without a separate translator, where assistance failed and whether the page remained usable. Ask for a short summary of the article to check understanding. Do not retain private page content.

The reader estimates that Pinyin alone solves about 70% of difficulties. Test this through voluntary feedback during reading sessions. A hover without a dictionary lookup does not prove understanding. Later compare independent recognition across passages of similar difficulty.

## Four environments from Prototype 4

| Environment | Exercise | Pass condition |
| --- | --- | --- |
| News article | Read headings, paragraphs and comments. Mark a hint known mid-paragraph. | Site font and character width remain intact. Paragraphs can grow. Removing a hint never shifts the line. |
| Social feed | Scroll into newly loaded posts and revisit earlier posts. | New text receives the chosen assistance once. No duplicated hints or broken controls. |
| Messages | Read short bubbles, enter text and switch to Hover only. | No added line spacing in Hover only. The composer stays usable. Message content stays out of history. |
| Busy portal | Compare narrow columns, links, fixed-height boxes, menus and ads before and after switching modes. | No automatic mode change. Hover only preserves original layout. Off restores the page. Links and controls remain usable. |

## Reading and dictionary

- [ ] Start with 经 familiar and 济 learning in 经济. Only **jì** appears. Hover either character. The word highlights immediately and **jīng jì** appears after 200 ms without moving text.
- [ ] Move off briefly and return within 150 ms. Move directly to another word and confirm the old reveal clears immediately.
- [ ] Click **jì**. Matching hints disappear immediately. Undo restores the previous state. Repeat, then reveal it again and click to restore learning. Verify after reload.
- [ ] Confirm 行 **háng** in 银行 while 行 **xíng** in 行走 remains independent. Repeat with 长 **cháng** in 长期 and **zhǎng** in 增长. Confirming both pronunciations adds two readings.
- [ ] Test 经济 and 經濟 independently. Check shared identical pairs such as 行 **háng** in 银行 and 銀行.
- [ ] Test long adjacent syllables in 增长. Only collisions trigger shrinking. Below the readable minimum use a floating label. Test large headings, narrow text, browser zoom, dark pages and below-text hints.
- [ ] In Hover only, reach the floating label from the word and change each syllable independently. Confirm the original layout is unchanged.
- [ ] Click 火车. Check aligned **huǒ chē**, “train”, and two actions. Expand to see 火 “fire” and 车 “vehicle” below the buttons. Change both without closing. Open another word and verify details start collapsed.
- [ ] Test alternate meanings, alternate readings and single-character fallback. Verify dictionary lookups do not automatically change recognition.
- [ ] Test placement near every viewport edge, scrolling, dismissal, hovering other words, normal link clicks, Alt + click and copying Chinese without annotations.

## Modes and learning

- [ ] Try all four modes and all three activation preferences. Confirm site activation and temporary Off remain distinct. Check separate tabs.
- [ ] Select Hover only at news.city.example. Open local.city.example and expect Hover only. Choose Adaptive at feed.circle.example and verify the city preference survives. Pause one tab with Off, then reopen the site and verify its last enabled mode.
- [ ] Verify the browser icon reflects activity. Test both popup and settings controls, including all five levels. Confirm individual choices survive.
- [ ] Check a familiar estimated reading twice for at least one second each, leaving between checks. It remains hidden. On the third check it quietly returns to learning. Repeat across sessions.
- [ ] Pass over characters quickly and hold continuously for several seconds. Confirm zero and one check respectively. Check attribution when moving within a word.
- [ ] Repeat with a confirmed reading. Counts increase without overriding recognition. Verify Adaptive and Hover only count, Full Pinyin and Off do not.

## Setup, progress and recovery

- [ ] Time both script paths with both initial readers. Try confident and uncertain samples, deselection, extra sentence, skipping and retaking. Preserve manual decisions on retake.
- [ ] Complete the personalised preview, practice and crowded-page demonstration. Confirm setup does not require a study session.
- [ ] Verify confirmed and additional estimated totals are disjoint. Check source breakdown, 30-day default, 7-day and all-time views, net decreases, Undo and ranking including confirmed readings.
- [ ] Search by character and Pinyin, filter each state, drill into check history and bulk edit selected readings. Verify other pronunciations remain untouched.
- [ ] Export and restore a test profile. Test malformed input without losing data. Cancel reset, then confirm on a disposable profile. Check the export and stored learning history for unintended page content.
