# Open Book · Reading guide

[Installation and development](../README.md) · [Calibration test results](continuous-calibration.md#local-trial-results)

## New in 0.4.9 · Continuous calibration

Choose **Refine my reading level** in the popup, General settings or Progress. On first use, **Start reading check** opens the original two sentences. **More assessment options** opens the new checks.

- **Quick calibration** gives you two short passages near your current level. Allow about a minute. Your level can move one step when at least five readings test that boundary and some evidence changes.
- **Full assessment** gives you six passages across five difficulty bands. Allow about five minutes. Use it when Quick checks leave your level unchanged and the hints still feel wrong.
- Select readings you can pronounce in context. Earlier answers carry forward unless tested again. Leaving a tested reading blank brings its hint back. Manual decisions always take priority. The offline bank contains 48 paired passages and avoids the last three saved sets for the selected script where possible.
- **Preview results** shows new readings tested and your proposed level. Compare **Current** and **Proposed** on the same practice text. Choose **Proposed** to edit and **Save calibration** to apply the new hints to open articles. If progress changed in another tab, choose **Refresh preview** and review the updated comparison first.
- **Reset assessment** clears answers and recent passage IDs and returns to Starter. It preserves manual learning decisions, restored hints, checks, past history and preferences. Back up before resetting.

Previously saved answers count once per character and underlying pronunciation. The reader uses the latest answer for each key and stores up to three sets of passage IDs per script. It keeps your previous starting level until you save a new assessment or change it yourself. No new site permissions are required.

**Backup compatibility.** Profiles with calibration history export version 2 files. Restore these with v0.4.9 or later. Keep a pre-upgrade copy if you need to return to an older build. Version 1 imports remain supported.

## Data management

Open **General settings → Clear history or reset**, or **Backup & restore** in the sidebar. Each reset asks for confirmation, offers a download first and clears Undo. Check the downloaded file before continuing. Site names and rules are optional, even for a full reset. A change to progress during confirmation cancels the reset.

| Action | What changes | What stays |
| --- | --- | --- |
| Clear history | Removes daily checks and lookup counts. The chart restarts today from your confirmed total. | Recognition, lifetime checks, partial progress toward restoring hints, corrections and preferences |
| Reset assessment | Clears assessment answers and passage history. Returns to Starter. | Manual choices, restored hints, checks, history, preferences and corrections |
| Reset learning | Removes reading decisions, assessment answers, counters and history. Returns to Starter. | Script, assistance, Pinyin appearance, pronunciation corrections, theme, activation, site rules and reminders |
| Reset everything | Stops open readers and clears learning, corrections and site rules, including exclusions and private reading. Returns to default settings and switches reminders off. | Chrome website grants, downloaded files and the first-install flag |

**Monthly reminders** are off by default. Enable them under **Save this profile**. After a calendar month, the toolbar popup offers a backup if your profile has changed since the last recorded export. Dismiss it for one month or turn reminders off. Starting a download resets the reminder for that revision. The extension cannot verify whether you kept the file. Reminders stay on this device.

**Compatibility.** Older version 1 JSON files still load. After clearing history, backups include the restart date and undated counts for each previously checked reading. Restore these files with v0.4.8 or later. Backups omit the reminder schedule, browser permissions, theme, activation policy and tab pauses.

**Quick trial.** In a disposable Chrome profile, check an estimated reading twice, clear history, then check it again. The third check should restore the hint and the chart should begin today. Cancel each reset first. Download a backup, confirm the desired reset and restore the file to compare your counts.

**v0.4.8 trial evidence.** Disposable Chromium profiles covered all three confirmations and cancellations, stale revisions, export before reset, private sites, tab pauses, legacy imports, restart and recovery from an aborted IndexedDB replacement. Calendar tests covered month ends and leap years. Run `node tests/mvp.mjs --data` after building to repeat these checks. Power loss, storage exhaustion, personal profiles and Firefox remain untested.

## Dedicated setup

A new installation opens setup in a browser tab. Updates and restarts leave it closed. To return, choose **Take initial assessment** or **Refine my reading level** in the toolbar popup, or **Refine my reading level** in General settings. Setup leaves activation and Pinyin appearance alone.

**Quick start.** Choose Simplified or Traditional, then **Skip and choose a level**. The five choices map to Starter through Advanced. Preview the hints and choose **Save settings**. Skipping preserves earlier assessment answers and adds no confirmations unless you explicitly mark a reading Known.

**Try the reading check.** Select 和 and check that both copies change together. Click either to clear them. Selecting 行 in 银行 should leave 行 in 步行 unselected. Choose **Preview results**, expand **Review readings and estimate**, and try the practice paragraph. Use **Back** to revise your answers. Saving takes you to instructions for enabling your first article.

**Reader trial.** For each reader and script, time the quick path from Welcome to Ready against two minutes and the reading check against five. Record any unwanted or missing hints, difficulty finding Undo and whether Hover only helps. Keep the article and answers private.

**v0.4.7 trial evidence.** The full Windows test suite passed with disposable Chromium profiles. It covered install and restart, both scripts, linked choices, the optional sentence, preview, practice, Undo, retaking, manual decisions and backup recovery. One automated run took 0.91 s for the quick path and 0.45 s for the scripted assessment, including the extra sentence. These measure automated clicks and dictionary loading, with a warm dictionary on the second path. Both readers’ timings, live sites, an in-place update and Firefox remain untested. The longer pronunciation fixture still flags 個 in 下個月.

## Settings and activation

Open **Settings** in the toolbar popup. Choose **Browser**, **Light** or **Dark** for extension screens. The theme follows the browser by default and leaves article colours alone. General settings also links to the assessment and backup tools. Use **Reading settings** for Pinyin and assistance.

- **Remember by site** is the default for new profiles. Turn on the switch next to a domain and allow Chrome access. Open Book remembers your last enabled mode across that domain and its subdomains. Public suffix data separates unrelated tenants on hosts such as github.io.
- **Manual** starts only when you turn on the current page. It uses the toolbar gesture without asking for ongoing access.
- **Automatic** asks for access to HTTP and HTTPS websites. It detects Chinese text locally, including text added after loading. Declining the prompt leaves the previous preference in place.
- In Remember or Automatic, switching a site off excludes it until you enable it again. **Off** in the mode grid pauses only this document until reload or another mode selection. A green book indicates active hints. Grey means inactive.

**Upgrade.** An explicitly saved master switch maps On to Automatic and Off to Manual. Check **Settings** for an access prompt if automatic reading no longer starts. Old exact site rules take precedence when present. Editing a rule saves the shared domain preference. Changing activation leaves browser grants in place. Review them in Chrome or remove broad access in Settings. Theme and activation stay in this browser. Optional site backups include the remembered modes, exclusions and private rules.

**Quick trial.** Pick Hover only on a Chinese article, open a sibling subdomain and check the toolbar title. Pause one tab and change a reading in another. Then exclude the site and reopen it. In Manual, reload after enabling a page and check that hints wait for you.

**v0.4.6 trial evidence.** The full Windows `npm test` suite passed, including themes, subdomains, separate grants, exclusions, tab pauses, private reading, restart and restore. The longer pronunciation sample still flags 個 in 下個月. Run `node tests/mvp.mjs --activation` after building to repeat the focused checks. Disposable Chromium profiles use fixture grants and a simulated denial of broad access. Check Chrome’s actual permission prompts, toolbar artwork and in-place upgrade on a personal trial profile before relying on the new behaviour. Firefox and both readers’ manual acceptance are outstanding.

## Pinyin appearance

Choose **Reading settings** in the popup or dashboard. Adjust inline Pinyin size (8–18 px), colour, opacity (20–100%) and position above or below the characters. The default is 10 px, automatic grey, 100% opacity, above. **Auto grey** uses a lighter grey alongside light page text. A custom colour stays fixed, so check its contrast on both backgrounds.

Switch the sample between **Full Pinyin** and **Adaptive** and try **Dark page**. These switches affect only the preview. **Adaptive assistance** adjusts which estimates are active. **Save settings** applies your choices to open readers and future pages. **Discard changes** returns to the saved settings. **Reset appearance** previews the default typography and leaves assistance alone. The popup’s **Pinyin size** selector saves immediately.

In an article, click a visible syllable above or below to change recognition. Hover in the same position to reveal a hidden syllable. Crowded hints shrink to 8 px and use hover when they still cannot fit. Floating labels and dictionary cards keep their own typography. Older backups use the defaults. Backups containing custom appearance settings require v0.4.5 or later.

**Live layout check.** Run `node tests/appearance-live.mjs` to repeat the public Chromium test. On the sampled [Wikipedia article](https://zh.wikipedia.org/zh-hans/人工智能), the pixel probe detected inline hints at 104 of 107 character positions above (10 px) and 95 below (14 px) at 100% zoom. At 125% it found 105 above and 97 below. On [Wikisource](https://zh.wikisource.org/wiki/背影), it found 116 of 116 in all four cases. Off restored the sampled paragraph dimensions and removed the layer and spacing markers. These probes measure nearby ink, not pronunciation accuracy.

**v0.4.5 trial evidence.** The full Windows test suite passed, including offline Chromium checks for preview, dark backgrounds, colour and opacity, below-text clicks, stale settings, Off, restart and restore. The longer pronunciation sample still flags 個 in 下個月. Firefox and personal profiles remain untested.

## Pronunciation corrections

Open **Corrections** in the popup or Progress sidebar. Enter 1–16 consecutive Chinese characters and choose **Review readings**. Select a pronunciation for each character you want to change. Leave the others on **Auto**. Choose **Save correction** to apply it in open readers. Use **Edit** or **Remove** in the saved list to change it later.

For a quick test, open a page containing 好学 and 好學 in Full Pinyin. Enter 好学, choose **hào** for 好 and leave 学 automatic. The first expression should show hào xué. The Traditional spelling keeps its own reading. Hover over 好 to see the **Personal** label. Remove the correction to return to the automatic reading.

- The reader matches the exact spelling within a continuous run of Chinese characters. A single character matches only a standalone word. Use a longer expression to narrow the context. If several expressions specify a reading at the same position, the longest wins.
- Choices come from the offline dictionary and the automatic reading. There is no free-text Pinyin entry. A combination without a matching word definition is labelled in the hover card. The popup dictionary still shows its original entries.
- Adaptive uses the corrected pronunciation to look up recognition. Predictable tone changes still apply to the display. Saving or removing a correction leaves recognition, check history and learning Undo intact.
- Saved expressions and choices live in the local profile and unencrypted JSON backups. Restoring an older backup without corrections clears the current list. Earlier extension versions may reject backups containing corrections. No new permissions are required.

**v0.4.4 trial evidence.** The full v0.4.4 test suite passed on Windows. Tests covered both spellings of 好学, overlapping expressions, stale edits, removal, restart, restored profiles and live Adaptive and Full Pinyin hints in offline Chromium. The longer language sample still flags 個 in 下個月. Firefox, live sites and personal profiles were not tested for that build.

## My readings

Open **My readings** from the popup or the Progress sidebar. The list contains readings you have marked, assessed or checked, plus active estimates. Use the popup dictionary to find words outside this list.

1. Search for a character such as 行 or a Pinyin prefix such as `hang`. Use `háng` or `hang2` for tone-specific results. Type ü as `ü`, `v` or `u:`. Changing the search or status filter clears the selection.
2. Filter by **Known**, **Estimated**, **Learning** or **Unassessed**. Learning includes hints restored after three checks. Unassessed includes checked readings with no decision or active estimate. The list starts with the most frequently checked readings.
3. Click a character to see its offline definition and checks by date. **Known** hides that reading in Adaptive and **Learning** shows the hint. Other pronunciations and distinct script forms stay independent.
4. To edit several readings, tick their boxes. The header checkbox selects only the rows currently listed. **Show more** adds 20 rows. Choose **Mark Known** or **Mark Learning**, review the character and pronunciation pairs, then apply or cancel. If another tab changes progress, review the updated list before trying again.

**Undo** reverses the latest deliberate change, including an entire group and its previous partial checks. Lifetime checks stay intact. Search and review do not log activity.

To try it, select two estimates, mark them Learning and check that both hints appear in an open Adaptive article containing those readings. Undo once to restore both estimates.

**v0.4.3 trial evidence.** The full `npm test` suite passed on Windows. Offline Chromium fixtures covered cancellation, conflicting edits, article updates, narrow layout and group Undo after restart.

## Progress

Open **Progress** in the popup. The dashboard works offline with existing profiles and backups.

- Expand **How you confirmed them** to separate assessment results from readings marked Known, including practice choices. Manual choices take priority. Additional estimates exclude both groups.
- Point at the chart or focus it and use the arrow keys to inspect daily confirmed totals. Switch from 30 days to 7 days or all time. Each day shows the net result of assessment, manual choices and Undo. Today shows the latest saved total. Changing assistance only affects active estimates.
- Under **Frequently checked**, select a character to see the dictionary entry for that pronunciation and its checks by day. The ranking uses lifetime checks, independent of the chart range. Choose **Known** or **Learning** to update your hints. **Undo** reverses the latest deliberate change across tabs.

To try it, hover over a character for a second in Adaptive on a non-private site. Open Progress, select that reading, change its status and undo it. The check count should stay the same throughout. Return to the dashboard after reading in another tab to refresh the totals.

## Initial assessment

Open the toolbar popup and choose **Take initial assessment** above Starting level. Choose Simplified or Traditional, then select characters you can pronounce in context. Repeated readings count once. The two sentences sample 55 distinct readings, including separate choices for 行 in 银行 and 步行. Borderline or inconsistent answers unlock a third sentence for the uncertain band. Preview the pronunciations and save, or skip and choose a level manually.

Adaptive hides confirmed readings and keeps hints for the ones left blank. The estimate uses consecutive bands with at least five examples and 80% recognition in each. Distinct forms in the other script are excluded from new estimates. **Refine my reading level** updates the readings sampled again and preserves manual choices. Assessment results are included in backups.

## Practice and calibration

The personalised preview doubles as a practice area. You can save immediately or try Adaptive before saving. You can also open **Practice** from the popup or **Skip and choose a level** during setup. When practising without an assessment, choose a script and starting level before marking readings. Saving a manual starting level leaves your previous assessment answers intact.

Read the short passage and change **Adaptive assistance** to see how many of its 42 character positions get hints. Hover or focus a character for its pronunciation and the word’s meaning. Click to mark a visible reading Known or restore a hidden hint as Learning. Identical readings change together. **Undo** walks back your practice edits. **Try Hover only** demonstrates crowded text without changing your tab.

If another assistance level would match at least two more of your distinct reading choices, Open Book suggests the closest level among the best matches. Ambiguous pronunciations do not drive suggestions. Choose the suggestion to try it. Your assessed starting level stays the same.

**Save assessment** or **Save settings** applies the settings and explicit choices together. Practice never logs automatic checks or dictionary counts. **Back** discards the practice edits and returns to setup. **Cancel** or closing the setup tab or practice popup discards the whole draft. If another tab changed progress, reopen practice to review the current profile.

## First article

1. Open a Chinese article and turn on its site in the toolbar popup. Starter is the default if you skip the assessment. Choose another rough level at any time.
2. Click a Pinyin syllable to toggle that character’s reading between Known and Learning. To bring back a hidden hint in Adaptive, hover where the hint would appear above or below the character and click the revealed syllable. You can also hover over a character or its Pinyin. On the word card, check the selected character, then click **Known** or **Learning**. You can also press **Shift+K** or **Shift+L** while pointing at the character or its Pinyin. A confirmation shows which reading was saved. In Adaptive, Known hides that reading and Learning keeps its hint. Full Pinyin keeps all hints visible and Hover only keeps them hidden until you point. Escape closes the card. The popup can undo the latest deliberate change, including the previous partial check count.
3. **Full Pinyin** shows all available readings where spacing permits. **Hover only** leaves page spacing alone. **Off** removes the layer and spacing from this tab. Wikipedia paragraphs can rewrap beside infoboxes. Constrained areas use hover.
4. Look up 银行, 行, or 我得去医院 in the popup. Press Enter to record a dictionary lookup count. The query itself is never stored.

## How hints work

Starting level sets the baseline for vocabulary estimates. Each script has 4,000 frequency-ranked character readings. These are rough estimates of coverage within the list. They cannot establish total vocabulary size or literacy. Skipping the assessment uses both scripts until you take it. Existing profiles keep their level and use the expanded lists, so more hints may be hidden after upgrading.

| Starting level | One script | Both scripts combined |
| --- | ---: | ---: |
| All hints | 0 | 0 |
| Starter | 100 | 131 |
| Everyday | 500 | 667 |
| Regular | 1,200 | 1,646 |
| Independent | 2,200 | 3,017 |
| Advanced | 4,000 | 5,457 |

The table shows maximum coverage before individual choices. Each character has one eligible pronunciation per script. For example, 行 xíng can be estimated while 行 háng in 银行 needs its own confirmation. Shared readings count once in the combined list and enter at the earlier of their two bands. Existing profiles can retake the assessment to test the expanded range. Manual choices stay in place.

**Adaptive assistance** sets the starting range. Minimal adds two bands, Light adds one, Balanced (default) uses the baseline, Extra removes one and Maximum disables all estimates. The range stops at either end of the table. Progress separates confirmed readings, additional baseline estimates and currently active estimates. Changing assistance preserves the baseline and partial checks. Older backups open with Balanced assistance.

**Refine hints as you read.** Point at a character and press Shift+L for Learning or Shift+K for Known. Adaptive updates open articles immediately. Try Undo in the popup to reverse the mark and its effect on nearby readings. Your marks carry across sites and sessions. The reader uses frequency rank as a rough measure of difficulty for each character and pronunciation. A rare word made of familiar characters can still be difficult.

Without enough assessment data, Adaptive shows hints for the least frequent 15% of the highest active band. After a new assessment, each active band with five or more answers reserves 5–25% for hints at 100–80% recognition, or 30% below that threshold. Each distinct Known mark counts once toward hiding nearby hints. A Learning mark counts twice in favour of showing them. Hiding a hint in that reserved range takes a net score of one, and beyond the selected range it takes three. With zero active bands, estimates stay off. Unranked readings receive no estimates. Manual choices, assessment answers and restored hints take priority. Only deliberate marks influence neighbouring readings, and predictions never count as confirmations.

Distinct readings of a character have separate keys. The same reading shares progress across contexts, including predictable tone changes. Different character forms are independent.

Adaptive hides known readings and eligible estimated readings. In Adaptive and Hover only, pointing at one character continuously for a second records one check until the pointer leaves. A brief dictionary reveal is insufficient. Three checks on an actively estimated reading bring its hint back. Confirmed readings stay known. Ambiguous candidates that disagree on pronunciation are excluded from automatic checks. Full Pinyin and Off never record checks.

## Site controls and privacy

**Private reading** suppresses checks and lookup counts for that site. Explicit choices and their net changes still save. Reading settings and progress live in extension-owned IndexedDB. Site preferences are separate from activity history. Counts use local calendar dates. There is no account, analytics or remote dictionary service. Reinstalling, deleting the profile or moving the unpacked extension may lose access to local progress.

**Backup & restore** downloads an unencrypted JSON file. Keep it private. Site rules are optional. A preview shows counts and date. Save your current profile before replacing it. Restoring never grants website access. If progress changes after preview, open the file again.
