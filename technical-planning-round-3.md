# Open Book · Personalisation and learning

Accepted in full as starting defaults. The four major decisions below correspond to questions 1, 5, 8 and 17. The approved UX and round 2 pronunciation rules remain in effect. Numerical thresholds still require testing with both readers.

## Accepted decisions

1. **Initial estimate.** Start conservatively. Use separate frequency and difficulty lists for each script, ranked by character and contextual reading. In Balanced, infer only common, dominant readings in well-supported bands. Never infer an alternate reading from a selection. Treat untested distinct forms in the other script as unassessed. Identical pairs share state.
2. **Assistance.** Vary the range of inferred knowledge around the assessment baseline. Minimal extends by two supported bands, Light by one, Balanced uses the baseline, Extra removes one, Maximum turns estimates off. Clamp at the available limits. Never hide explicit learning choices or restore hints for confirmed readings through this control. Keep baseline estimates separate from active display coverage.
3. **Growth.** Do not expand the inferred range from reading behaviour alone. Confirm individual readings immediately on explicit action. Recalculate broader estimates on assessment or a deliberate starting-level change. No time decay.
4. **Retakes.** Replace assessment evidence only for resampled readings. Preserve previous selections elsewhere, manual decisions everywhere and readings restored by three checks unless explicitly reconfirmed. Recompute the inferred range using the new sample. Record changes prospectively.

## Assessment defaults for testing

- Use two natural sentences with hand-verified reading keys and optional third sentence. Score each distinct character and underlying pronunciation once. Link repeated instances of the same pair during selection. Distinguish different readings.
- Rate initial bands by selected unique readings divided by sampled unique readings. Trial threshold of 80% with at least five distinct examples per band. Require consecutive passing bands from easiest upwards. If evidence is sparse, contradictory or within one selection of crossing the threshold, offer a third sentence targeting the uncertain band. If still unclear, use the lower supported range. Tune with both readers. A short sample cannot establish exact vocabulary size.
- Selected pairs are assessment confirmations. Unselected pairs stay assisted regardless of frequency. Skip offers rough starting levels mapped to increasing ranges of common readings, with no confirmations. Preview before practice.

## Reading rules and checks

- Resolve original character and underlying contextual pronunciation first. Manual state overrides all other sources. Apply the most recent applicable assessment decision or three-check restoration, then eligible estimates, then show help for unassessed readings. Preserve the reason for each decision.
- Adaptive and Hover only count a single uninterrupted second on the individual character, once until exit. Moving between characters starts a fresh timer. Revealing the word after 200 ms does not count. Full Pinyin and Off do not count. Cancel on tab hiding or loss of focus. Private reading suppresses automatic recording. Exclude uncertain assignments from automatic changes.
- Keep lifetime checks separate from the three-check counter. Count towards restoration only while the reading is actively estimated known. Preserve partial counts across sessions and assistance changes. Reset the restoration counter on explicit reclassification. Undo restores the previous decision and counter. Dictionary lookups alone do not affect recognition.
- Confirmed and additional estimated totals are disjoint. Label baseline estimates separately from the display setting. Chart net confirmed readings only. Never present the estimate as a literacy score.

## Validation before release

Test both scripts and readers on fresh passages. Compare which hints readers would add or remove. Check duplicates, low or inconsistent scores, skipped setup, level extremes, alternate readings, private mode, reassessment, Undo and restoration across sessions. Use the article completion and understanding test. Do not retain private passages.
