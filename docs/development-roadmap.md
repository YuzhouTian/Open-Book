# Open Book · Development and release

Accepted development plan. All five technical rounds are complete. Prototype 4, the [UX specification](ux-design.md) and [acceptance checklist](acceptance-checklist.md) define the full personal-use release.

**Latest Chrome trial — [v0.4.9, continuous calibration](continuous-calibration.md). Next build — v0.5.0, Firefox compatibility and migration.** Follow the release order below and the [technical design](technical-design.md). Update status and record test results and outstanding checks with each build. A shipped trial does not imply that both readers have completed manual acceptance.

## Release decisions

1. Define the Chrome MVP as a usable article reader with persistent learning and safe backup. Finish the full approved personal-use scope in later builds.
2. Finish Chrome personalisation through v0.4.9, then validate Firefox in v0.5.0. Share product code and run the same acceptance tests in both browsers as remaining features land.
3. Start with private development builds for the two readers. Plan signed, unlisted Firefox distribution for sustained use. Reserve public listing and external reporting for a separate release decision.

## Completed Chrome trials

| Build | What the reader can try | Evidence required to move on |
| --- | --- | --- |
| 0.1 · Chrome layout trial | Enable on a chosen site, compare inline and floating hints for a limited verified vocabulary, then switch Off. No learning records. | Compare hybrid positioning with native Ruby and overlays on matched samples. Exercise news, changing feeds, artificial message threads and a busy portal. Verify wrapping, selection, clean copying, links, editing, zoom, scrolling, repeated changes and full restoration. Document unsupported cases. |
| 0.2 · Language trial | Read unfamiliar passages in either script, reveal contextual pronunciation and open the dictionary offline. | Verify code and data licences. Compare engines on the same reviewed passages. Report coverage, segmentation errors, overall and ambiguous pronunciation results separately. Test names, mixed text, regional alternatives, word fallback and uncertain readings. |
| 0.3 · Chrome MVP | Pick a rough starting level, use all four modes, change recognition, Undo, restore hints after three checks, use private reading, export and restore. | Verify site permissions, exclusions, remembered activation and tab pauses. Confirm persistence across restart, multi-tab updates, private activity suppression and backup recovery. Try the article test with each reader. Investigate failures and record limits before expanding scope. |
| 0.4.0 · Chrome reading trial | Assess recognition in either script and tune Adaptive assistance. | Check independent pronunciations, baseline estimates and five assistance levels. |
| 0.4.1 · Practice | Try hints before saving settings. | Check calibration, skip, cancellation, retakes and conflicting updates. |
| 0.4.2 · Progress | Inspect confirmed totals, estimates, daily history and frequent checks. | Verify decreases, date ranges, offline definitions, recognition edits and Undo. |

## Approved release sequence

Each build must pass the existing test suite and add regression coverage for its changes. Record manual checks separately, including browser and untested environments. Keep the previous tag and verify existing profiles and backups still work.

| Version | Status | Reader goal | Acceptance criteria |
| --- | --- | --- | --- |
| v0.4.3 | Released | My readings | Search by character or Pinyin, filter Known, Estimated and Learning, and inspect daily checks. Edit one or several selected readings. Preserve other pronunciations and script forms. Verify cancellation, stale changes, Undo including partial counters, daily totals, tab updates and persistence. |
| v0.4.4 | Released | Pronunciation corrections | Choose, review and remove local corrections for an expression. Test ambiguous contexts in both scripts. Apply corrections before recognition without changing knowledge. Verify restart, backup and restore. |
| v0.4.5 | Released | Pinyin appearance | Preview size, colour, opacity and position live. Verify saved settings on real pages, above and below text, zoom, collisions, dark backgrounds and full restoration with Off. |
| v0.4.6 | Released | Settings and activation | Provide sidebar settings, browser/light/dark themes, active icon and compact popup. Test automatic, manual and remembered activation across subdomains, exclusions, site permissions, private reading and independent tab pauses. Preserve prior preferences on upgrade. |
| v0.4.7 | Tested locally | Dedicated onboarding | Open setup in a tab on installation. Test both scripts, skip, linked duplicates, uncertain bands, preview, practice and retake with both readers. Preserve manual choices. Measure against two minutes for setup and five for assessment. |
| v0.4.8 | Tested locally | Data management | Offer optional monthly reminders after changes and export before reset. Confirm and cancel history-only, learning and full resets separately. Preserve counters and restart charts correctly after clearing history. Test older backups, migrations, interrupted restores and invalid files on disposable profiles. |
| [v0.4.9](continuous-calibration.md) | Local trial · reader feedback pending | Continuous calibration | Offer fresh quick and full retakes in both scripts. Accumulate unique answers, preview changes, update Adaptive in open tabs and preserve manual choices. Verify reset, old backups, restart and held-out reading results. |
| v0.5.0 | Next | Firefox compatibility and migration | Repeat Chrome reading tests in Firefox. Import a copy including v0.4.9 calibration and compare states, history, corrections and preferences. Verify independent permissions, no silent replacement and restart persistence. Require signed-build evidence before recommending daily migration. |
| v0.6.0 | Planned | Language, performance and layout | Compare reviewed fixtures in both scripts and browsers, reporting segmentation, gaps and ambiguous errors separately. Measure cold and warm starts against the targets below. Repeat all four layout environments and verify offline fallback, copying, scrolling and Off. Test local diagnostics without retaining page content. |
| v1.0.0 | Planned | Stable personal release | Complete the full checklist in both browsers and the article test with both readers. Resolve release blockers and document remaining limitations, installation, updates, licences, backup and recovery. Verify offline operation and absence of reporting traffic. |

## Engineering defaults

- Keep one TypeScript project with separate browser integration, rendering, language, learning, storage and interface modules. Isolate browser permissions, background execution and packaging. Keep browser-specific tests alongside shared behaviour tests.
- Use disposable profiles, synthetic messages and permitted text fixtures. Run automated checks for language examples, state transitions, storage upgrades and interactions. Check layouts with screenshots and measurements on fixed samples. Repeat manually on Chinese news, Wikipedia, Xiaohongshu, Douyin and browser messaging where available. Record untested sites explicitly.
- Measure time to first visible hints from text availability, targeting 300 ms on a typical warm article. Report cold starts separately. Establish baselines before judging provisional accuracy goals of 99% overall and 95% on ambiguous characters. Do not improve accuracy figures by omitting unresolved cases.
- For the article test, each reader chooses unfamiliar material they would normally abandon, reads in Adaptive and gives a short summary. Record completion without an external translator, unwanted or missing assistance and page problems without retaining the article or private text.
- Stop promotion of a build for data loss, unintended disclosure, broken page controls or failed restoration. Retain the last tested build and a compatible export before migration. Verify recovery on disposable data.
- Keep external reporting inactive in early builds. Before enabling it, review consent, provider logs, permitted fields and actual outgoing requests. A public release or external submission needs a separate decision.

## Development workflow

The [test workflow](../.github/workflows/test.yml) covers the Chromium extension and Firefox shared-code checks on pushes to main and pull requests. For v0.5.0, extend browser coverage to the packaged Firefox add-on, including permissions, activation, background lifecycle and migration through the actual import screen. Keep the manual signed-build and reader checks separate.

Use the existing repository for source, tests, decisions and release notes. Start with TypeScript and evaluate WXT for packaging, Preact for extension screens, Vitest for logic and Playwright for supported browser scenarios. Check extension behaviour in the target browsers directly. Keep automated checks in GitHub Actions once the build exists.

For 0.1, load a local [unpacked Chrome build](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world). For Firefox, test locally before requesting approval for [unlisted signing](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/). Keep the two readers' profiles separate. Cross-browser migration uses an exported copy. Live sync, mobile, image recognition, video, audio and optional AI remain future considerations.

At each milestone provide the build, a short test guide, changes, known limitations and the decisions that need review. Handle routine engineering independently. Flag changes to approved behaviour, learning policy, privacy, costs, scope or distribution before proceeding.
