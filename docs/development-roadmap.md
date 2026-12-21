# Open Book · Development and release

Accepted development plan. All five technical rounds are complete. Prototype 4, the [UX specification](ux-design.md) and [acceptance checklist](acceptance-checklist.md) define the full personal-use release.

**Next build — 0.1, Chrome on Windows.** All milestones below are planned. Start with the [technical design](technical-design.md) and test the four page environments before integrating the full language engine.

## Release decisions

1. Define the Chrome MVP as a usable article reader with persistent learning and safe backup. Finish the full approved personal-use scope in later builds.
2. Start Firefox validation immediately after the Chrome MVP. Share product code and run the same acceptance tests in both browsers as remaining features land.
3. Start with private development builds for the two readers. Plan signed, unlisted Firefox distribution for sustained use. Reserve public listing and external reporting for a separate release decision.

## Milestones

| Build | What the reader can try | Evidence required to move on |
| --- | --- | --- |
| 0.1 · Chrome layout trial | Enable on a chosen site, compare inline and floating hints for a limited verified vocabulary, then switch Off. No learning records. | Compare hybrid positioning with native Ruby and overlays on matched samples. Exercise news, changing feeds, artificial message threads and a busy portal. Verify wrapping, selection, clean copying, links, editing, zoom, scrolling, repeated changes and full restoration. Document unsupported cases. |
| 0.2 · Language trial | Read unfamiliar passages in either script, reveal contextual pronunciation and open the dictionary offline. | Verify code and data licences. Compare engines on the same reviewed passages. Report coverage, segmentation errors, overall and ambiguous pronunciation results separately. Test names, mixed text, regional alternatives, word fallback and uncertain readings. |
| 0.3 · Chrome MVP | Pick a rough starting level, use all four modes, change recognition, Undo, restore hints after three checks, use private reading, export and restore. | Verify site permissions, exclusions, remembered activation and tab pauses. Confirm persistence across restart, multi-tab updates, private activity suppression and backup recovery. Try the article test with each reader. Investigate failures and record limits before expanding scope. |
| 0.4 · Firefox trial | Import a copy of the Chrome profile and repeat the reading session in Firefox. | Compare states, counts, corrections where present and settings. Test independent browser permissions and no silent overwrites. Confirm persistence in a signed build before recommending migration for daily use. |
| 0.5 · Full personalisation | Take or skip the assessment, preview, practise, retake, tune assistance, correct pronunciations, inspect progress and bulk edit readings. | Validate both scripts, two separate profiles, five levels, history, reminders, resets, migrations and all remaining approved controls. Test the hidden diagnostic view without storing page content. |
| 1.0 · Personal release | Use a stable version for everyday reading in either browser. | Repeat the full acceptance checklist in both browsers. Confirm offline operation and review unresolved issues. Document installation, updates, backup, recovery, licence notices and known limitations. |

## Engineering defaults

- Keep one TypeScript project with separate browser integration, rendering, language, learning, storage and interface modules. Isolate browser permissions, background execution and packaging. Keep browser-specific tests alongside shared behaviour tests.
- Use disposable profiles, synthetic messages and permitted text fixtures. Run automated checks for language examples, state transitions, storage upgrades and interactions. Check layouts with screenshots and measurements on fixed samples. Repeat manually on Chinese news, Wikipedia, Xiaohongshu, Douyin and browser messaging where available. Record untested sites explicitly.
- Measure time to first visible hints from text availability, targeting 300 ms on a typical warm article. Report cold starts separately. Establish baselines before judging provisional accuracy goals of 99% overall and 95% on ambiguous characters. Do not improve accuracy figures by omitting unresolved cases.
- For the article test, each reader chooses unfamiliar material they would normally abandon, reads in Adaptive and gives a short summary. Record completion without an external translator, unwanted or missing assistance and page problems without retaining the article or private text.
- Stop promotion of a build for data loss, unintended disclosure, broken page controls or failed restoration. Retain the last tested build and a compatible export before migration. Verify recovery on disposable data.
- Keep external reporting inactive in early builds. Before enabling it, review consent, provider logs, permitted fields and actual outgoing requests. A public release or external submission needs a separate decision.

## Development workflow

Use the existing repository for source, tests, decisions and release notes. Start with TypeScript and evaluate WXT for packaging, Preact for extension screens, Vitest for logic and Playwright for supported browser scenarios. Check extension behaviour in the target browsers directly. Keep automated checks in GitHub Actions once the build exists.

For 0.1, load a local [unpacked Chrome build](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world). For Firefox, test locally before requesting approval for [unlisted signing](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/). Keep the two readers' profiles separate. Cross-browser migration uses an exported copy. Live sync, mobile, image recognition, video, audio and optional AI remain future considerations.

At each milestone provide the build, a short test guide, changes, known limitations and the decisions that need review. Handle routine engineering independently. Flag changes to approved behaviour, learning policy, privacy, costs, scope or distribution before proceeding.
