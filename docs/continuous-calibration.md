# v0.4.9 · Continuous calibration

**Chrome trial.** Implementation specification for the [roadmap](development-roadmap.md). The sampling and scoring numbers below are trial defaults. Validate them with both readers before release.

When Adaptive hides too much Pinyin, a reader should be able to spend a minute on unfamiliar text, see what would change, then return to the same article. Each saved check should improve the evidence available for the next one. A reader who prefers more practice can take a longer check. Everything runs locally and offline.

## Reader experience

1. Keep first-run setup, script selection, skip, rough starting level and practice. Start new readers with the existing introductory check. Give its passages stable IDs so the first retake can avoid them.
2. Replace **Retake assessment** in the popup and General settings with **Refine my reading level** for assessed readers. Keep a route for people who skipped. Open the existing setup tab with the saved script selected. Show how many distinct readings have been tested and offer the choices below.
3. Present one passage at a time without Pinyin. Ask readers to select each character they can pronounce in context. Link identical reading keys across the whole session. Back retains answers. Explain that unselected readings on completed passages will receive hints. Confirm an entirely blank submission. Closing or cancelling discards the draft.
4. Preview the current and proposed level, newly tested count, changes to confirmed readings and a side-by-side hint count on the **same** practice text. Let readers switch between current and proposed Pinyin on that text. Explain limited evidence, unchanged levels and manual overrides. Show band results as “8 of 12 tested” with a short explanation. Targeted samples cannot establish an exact vocabulary percentage.
5. **Save calibration** applies the preview once and refreshes open Adaptive tabs. Keep **Back** and **Cancel** available until save. Offer practice before saving. Leave the article location, mode, site rules, assistance and appearance alone unless deliberately changed.

| Choice | Trial scope | Purpose |
| --- | --- | --- |
| Quick calibration | About 1 minute, two short passages, aim for 15–25 distinct readings | Probe the least certain band near the current level. |
| Full assessment | Under 5 minutes, four to six passages, aim for 55–80 distinct readings | Recheck the full range with at least five ranked readings per band. |
| Reset assessment | Separate confirmed action with backup link and preview of losses | Clear assessment evidence and start again while keeping reading decisions. |

## Passage bank and selection

- Add an offline, versioned bank of original short texts. Start with at least 30 paired passages across daily life, travel, work, culture and news. Expand until the rotation tests pass. Each entry has a stable ID, topic, Simplified and Traditional text and hand-reviewed underlying pronunciation keys aligned to Han characters. Use the existing tone and contextual reading conventions. Review both scripts independently.
- Validate unique IDs, duplicate text, key alignment, polyphones, punctuation, linked repeats, rank coverage and dictionary disagreements. Derive band counts from the actual keys in each script. Reserve separate evaluation passages that the sampler cannot select.
- Build a pure selector with injectable tie-breaking for tests. Choose the whole set before rendering. Exclude the introductory set on retakes and the last three saved sets for that script. Never duplicate a passage within a session. With a small remaining pool, relax the oldest exclusion first and show a reuse notice. Prefer unseen texts, then those with more untested keys and varied topics. Reuse common characters naturally.
- For Quick, consider the current band and its neighbours, clamped to bands 1–5. Prioritise bands with fewer than five tested readings, then the result nearest the 80% boundary. Break ties toward the current band, then the easier one. Aim for at least five new target keys. Skip well-established easy material when another candidate needs evidence.
- For Full, reserve enough passages to meet every band minimum before optimising freshness. Check feasible combinations at build time. If a set cannot meet the minimum, offer Quick or a new selection and explain why. Never interpret missing coverage as a wrong answer.

## Evidence and prediction

Use the existing character plus underlying pronunciation key. Shared keys contribute in either script where ranked. Distinct forms and alternate pronunciations stay separate. This milestone estimates reading familiarity. Whole-word comprehension and semantic difficulty remain future work.

1. **Accumulate distinct evidence.** Reuse each record's assessment boolean. A saved answer replaces the previous answer for that key. Keep all other answers. Repeating the same set cannot inflate the sample size. Unranked answers affect only the exact reading. Skip and abandoned sessions add no evidence.
2. **Recompute the baseline.** For each active-script band, count positive answers and total distinct assessed keys. Use the existing 80% threshold and five-key minimum. Full and introductory checks set the highest consecutive supported level. Quick starts from the saved level and changes it by at most one band per save. A move requires five distinct keys in the relevant band this session, including at least one new or revised answer. Promote when the next band and all lower bands pass cumulatively. Demote only on a tested, failing current band. If evidence conflicts across bands, recommend Full. A skipped level stays usable with sparse data.
3. **Refine within a band.** For a supported band with a passing result, trial showing hints for the least frequent 25% at 80% recognition, tapering linearly to 5% at 100%. Round the number of readings to the nearest integer. Use the existing 15% margin where evidence is sparse. For a failing band inside a manually selected range, trial a 30% margin. Apply the evidence to each covered band with enough data. Leave untested lower bands unchanged and keep the current 15% margin at the top when unsupported. Compare these settings with the current predictor before shipping.
4. **Preserve precedence.** Manual Known or Learning wins over assessment. A hint restored after three eligible checks stays visible until explicitly reconfirmed. Assessment answers govern sampled keys. For remaining eligible keys apply assistance and the existing nearby-rank votes from manual marks. Do not count a mark twice as assessment evidence. Checks alone never promote a band. Maximum disables estimates. Ambiguous readings keep their existing safeguards.
5. **Keep counts honest.** Only actual confirmations change known totals and today's net history. Changing estimates cannot create records or rewrite earlier days. Show distinct assessment coverage separately from active estimates. All views use the same predictor, including practice, progress, settings and restored backups.

**Worked example.** A reader has 8 of 10 correct in Everyday. A quick check repeats two correct answers and adds five new keys, two correct. The cumulative result is 10 of 15, so Everyday now falls below 80%. If Everyday was the current level, preview a move to Starter. A previously marked Known reading stays Known. Cancelling keeps 8 of 10 and the old display. Repeating an identical saved result cannot add another five keys.

## Data and transaction rules

- Extend the existing profile with optional calibration metadata containing a bank version and the last three saved passage-ID arrays per script. Bound each array to six unique IDs. Keep assessment booleans as the source of truth. Derive scores on demand. Store no article text, URLs, draft answers or raw session log.
- Read existing profiles and version 1 backups without changing their saved level on load. Count legacy answers once and start with empty rotation history. Preserve the current predictor until the first new assessment save by using the presence of calibration metadata to enable band margins. On a bank revision discard obsolete rotation IDs only.
- Export a version 2 snapshot when including calibration metadata. Accept versions 1 and 2 with strict version-specific validation. Update backup preview and restore, types and fixtures together. Tell readers older builds cannot import version 2. Keep a pre-upgrade export for rollback. The existing IndexedDB object store can hold the optional field.
- Send mode, script, bank version, passage IDs, selected keys and expected revision to the worker. Reconstruct the sample locally. Reject unknown IDs, repeated IDs, invalid sizes, foreign keys and stale revisions. Run the same pure update on a clone for preview and in one transaction for save, including practice marks. On conflict offer a refreshed preview with the draft intact. Broadcast only after commit. Cancelled and failed writes must leave rotation, counts and hints untouched. Drafts carry no authority to overwrite a newer profile.
- Assessment reset clears all assessment answers and rotation metadata, removes empty records and returns the starting level to Starter. Preserve manual and restored states, check counts, partial checks, corrections, script, preferences, site rules and historical entries. Record today's confirmation delta, invalidate stale Undo and refresh open tabs. History-only reset keeps calibration. Learning and full reset clear it. Confirm scope before any reset.

## Implementation order

| Step | Files and work | Exit check |
| --- | --- | --- |
| 1. Fixtures and bank | Extract the existing samples from `src/vocabulary.ts` into a bank module. Add a validator and deterministic selector tests in `tests/calibration.mjs`. | Reviewed paired samples, reproducible rotation and full coverage in both scripts. |
| 2. Scoring | Separate sample construction from scoring. Implement cumulative evidence, preview and prediction in `src/vocabulary.ts` and `src/learning.ts`. | Worked example, sparse data, repeat saves, conflicting answers, script changes and precedence pass unit tests. |
| 3. Persistence | Extend `src/client.ts`, `src/profile-service.ts`, `src/data.ts`, `src/learning.ts` and `src/backup.tsx`. Reuse `transact` and the existing profile change notification. | Old and new backup round trips, reset scopes, concurrent saves and interrupted writes pass. |
| 4. Reader flow | Update `src/popup.tsx`, `src/GeneralSettings.tsx`, `src/setup.tsx`, `src/PracticePanel.tsx` and `src/progress.tsx`. Keep draft evidence in the preview. | Keyboard and pointer flows, comparison, cancellation and conflict recovery work in Chromium. |
| 5. Verify and package | Extend `tests/setup.mjs`, `tests/practice.mjs`, `tests/data.mjs` and `tests/mvp.mjs`. Include new tests in `npm test`. Update README and manifest for the build. | Complete the checks below, document remaining limits and prepare a v0.4.9 trial. |

## Local trial results

The bundled bank has 48 paired passages. Run `node tests/calibration.mjs` after building. Across 240 seeded checks covering both scripts and every starting level, Quick sampled 18–23 distinct readings and Full sampled 54–65. No selected passage repeated within the three-set exclusion window. Each Full check covered at least five distinct ranked readings per band. Quick probes the next band when every band through the current one passes and recognition in the current band reaches 95%. This avoids stalling on a band that ties the next one.

Run `node tests/mvp.mjs --calibration` for the offline Chromium workflow. Tests cover cancellation, Back, blank submission, stale preview recovery, profile reset, version 2 file export and restore, stale duplicate save rejection and hint updates in two open articles. The full suite also checks first use, Traditional retakes, persistence and legacy profiles. In a separate disposable Chromium profile with BBC access pre-granted, saving a Full assessment with one selected reading changed Regular to All hints. Pinyin increased on the already open BBC Chinese homepage without reloading.

### Simulated comparison on unseen prose

`node tests/calibration-holdout.mjs` compares the previous fixed margins with the new margins at identical levels and with identical saved responses. Seven simulated readers recognise all readings up to seven different frequency cutoffs. Test passages are separate from the assessment bank. Each cell reports previous → new errors over the same number of untested, unambiguous ranked keys across readers. Different stages have different denominators as more keys are tested.

| Script | Saved checks | Missing hints / unknown | Unnecessary hints / known |
| --- | --- | --- | --- |
| Simplified | Full | 5 → 5 / 82 | 7 → 6 / 163 |
| Simplified | + Quick | 4 → 4 / 82 | 8 → 7 / 158 |
| Simplified | + Quick | 1 → 1 / 82 | 17 → 16 / 151 |
| Simplified | + Full | 1 → 1 / 73 | 17 → 17 / 128 |
| Traditional | Full | 4 → 3 / 81 | 9 → 7 / 164 |
| Traditional | + Quick | 3 → 2 / 79 | 10 → 8 / 157 |
| Traditional | + Quick | 0 → 0 / 79 | 18 → 16 / 152 |
| Traditional | + Full | 3 → 2 / 75 | 10 → 8 / 131 |

These are synthetic regression checks. They isolate the margin change and assume recognition follows rank. The results cannot establish real reader accuracy, completion time or improvement after each session. Collect the two reader trials separately before treating the scoring defaults as validated.

## Release checks

- [ ] Simulate three Quick and three Full sessions per script with fixed seeds. Record repeated passage IDs, new key counts, band coverage and fallback behaviour. Verify no repeats while eligible alternatives meet the constraints.
- [ ] Verify 4/5 passes and 3/4 is insufficient. Test the worked example, corrected prior answers, same-key repeats, skipped baseline, ambiguous readings, Maximum, manual overrides and three-check restoration.
- [ ] Exercise Back, blank answers, cancel, tab closure, stale draft recovery and double save. Compare preview with saved counts and actual hints. Ensure a second Adaptive tab updates while paused, Full Pinyin and Hover only tabs keep their modes.
- [ ] Confirm assessment reset can be cancelled and preserves manual changes. Test every existing reset, restart, version 1 import, version 2 round trip, corrupt metadata and offline operation. Inspect exports for unintended content.
- [ ] With both readers, time Quick and Full. On unseen evaluation text collect independent recognition answers before revealing hints. Compare the current predictor and proposed predictor on the same keys after successive checks. Report missed hints among unknown keys and unnecessary hints among known keys separately, with counts and denominators. Investigate any increase in missed hints before promoting the new margins. Record manual results separately from automated checks.
