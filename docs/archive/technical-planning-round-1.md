# Open Book · Technical decisions, round 1

These are planning decisions for the personal-use release. Prototype 4 remains the UX reference. Implementation and real-site validation are pending.

## Platforms and architecture

- **1–4.** Build the Chrome MVP on Windows. Keep Edge compatibility in mind and prioritise Firefox after the Chrome MVP because it is the owner's everyday browser. Avoid unnecessary OS dependencies. Keep the language and learning engines reusable for future mobile work. Support two initial readers using separate installations or browser profiles.
- **5–6.** All reading, dictionary and learning features work locally without generative AI. Automatic reporting is a separate network feature covered below.
- **7–10.** Use TypeScript and separate the reader, language engine, learning engine and storage within one extension. Use lightweight browser code for annotations and a UI framework for extension screens. Reuse maintained components after checking licences for code and data separately.

## Website behaviour

- **11–13.** Test hybrid annotation positioning. Preserve character widths and horizontal wrapping. Allow extra vertical space in Adaptive and Full Pinyin. If a section cannot accommodate inline hints safely, offer floating pronunciation on hover there without changing the selected mode.
- **14–16.** Use general content rules, small site-specific fixes where needed and incremental processing of new or changed text. Avoid repeat annotation.
- **17–20.** Start with regular and dynamically loaded main-page text. Consider embedded pages later where permitted. Skip existing pronunciation annotations. Off removes modifications immediately without reloading or undoing site changes.

## Permissions and privacy

- **21–23.** Request access on first site enablement, including related subdomains where appropriate. Provide persistent site exclusions from automatic activation.
- **24.** Offer private reading per site without recording checks or lookups. Keep explicit learning changes.
- **25–26.** The owner chose anonymous analytics enabled by default with opt-out and automatic anonymous error reporting. These require a reporting destination and network access. No provider or event list has been approved. Verify browser disclosure and consent requirements before enabling transmission.

## Performance and validation

- **27–32.** Process visible content first, then nearby and remaining text. Move heavy language work to a worker. Target 300 ms for visible text on a typical article once available, measuring cold starts separately. No fixed size cap. Share expensive resources where practical while keeping tab state independent. On serious failure, undo unsafe changes and preserve the page.
- **33–35.** Build an annotation and layout proof of concept first. Test Chinese news, Chinese Wikipedia, Xiaohongshu, Douyin and browser messaging. Start with artificial conversations before voluntary personal testing.
- **36–37.** Combine visual inspection and automated layout and interaction checks. Demonstrate the annotation system on news, a changing feed, messages and a crowded portal. Record limitations in each.
- **38.** Ask about material trade-offs. Handle routine engineering decisions independently and document the reasoning.
