# Open Book

**Heritage Chinese Reading Companion · Desktop browser extension**

Open Book is the working name. The reader chose the open-book icon and approved the reading experience in Prototype 4. Product discovery, feature discovery and the first UX design pass are complete. **All five technical planning rounds are approved.** Development starts with a Chrome layout trial on Windows. No production extension has been built yet.

| Start here | Contents |
| --- | --- |
| [Technical design](docs/technical-design.md) | Architecture, Chinese processing, personalisation, local data and privacy |
| [Development roadmap](docs/development-roadmap.md) | Milestones, release criteria and browser rollout |
| [UX specification](docs/ux-design.md) | Agreed interactions, design defaults, learning rules, screen layouts and prototype history |
| [Acceptance checklist](docs/acceptance-checklist.md) | Reading session, real website tests, data checks and examples for both scripts |

## Why build this?

A heritage Mandarin speaker can follow a family conversation yet abandon an article after several trips to a translator. Full English translation removes much of the opportunity to practise recognising characters. Our aim is to keep the reader in the original Chinese text and gradually reduce the help they need.

The initial reader is confident with conversational Mandarin and Pinyin, has elementary literacy and finds character recognition the biggest obstacle. Formal vocabulary can also be unfamiliar. The reader estimates that Pinyin alone resolves about 70% of difficulties. Test that estimate with real reading sessions.

Start with desktop news and web content. Messages, Douyin and Xiaohongshu motivate the broader vision. Native iPhone apps and text inside images or video require separate exploration. Begin with personal use and consider a wider release for heritage speakers later. Prefer everyday reading over compulsory study or flashcards.

**First success test** — Can the reader comfortably finish an article they would otherwise abandon without opening a separate translator? Longer term, compare independent recognition and reliance on hints across passages of similar difficulty.

## The reading experience

Keep the reader on the original website. In **Adaptive**, show tone-marked Pinyin above unfamiliar readings only. With 经 familiar and 济 unfamiliar, 经济 gets just **jì**. Hover for **jīng jì**, click the word for an English translation or click the hint to mark that reading known. Undo is available.

The toolbar also offers **Full Pinyin**, **Hover only** and **Off**. The reader chooses Hover only for crowded pages. It shows a clickable floating pronunciation label without adding line spacing. Remember the last enabled mode across the site and its subdomains. Off pauses only the current tab.

Recognition belongs to a character and its pronunciation. Knowing 行 as **háng** in 银行 leaves **xíng** in 行走 independent. Visually distinct Simplified and Traditional forms are tracked separately. Explicit choices take priority over estimates.

## First personal-use release

| Area | Scope |
| --- | --- |
| Reading | Contextual pronunciation, both scripts, selective hints, full-word hover and four modes |
| Dictionary | Translation first, aligned Pinyin, expandable alternative readings and character meanings, one-click recognition changes |
| Personalisation | Persistent decisions, Undo, three deliberate checks to restore estimated hints, five assistance levels |
| Browser controls | Remembered site activation by default, automatic and manual options, quick controls and detailed settings |
| Onboarding | Short assessment or proficiency choice, personalised preview, interactive practice and reassessment |
| Progress | Confirmed and estimated readings, history, ranked checks, searchable readings, bulk edits, export, import and reset |

Later possibilities include audio, selected-sentence translation, manual phrase lookup, iPhone workflows, text in images or video and wider distribution. No mandatory flashcards, streaks or full-page English translation.

## Next build · 0.1 Chrome layout trial

Test a small verified vocabulary on news, a changing feed, artificial conversations and a crowded portal. Compare annotation approaches and check text wrapping, selection, copying, links, editing and clean removal. Record limitations against the [four environments](docs/acceptance-checklist.md#four-environments-from-prototype-4). Prototype 4 used simulated pages. No live-site results have been recorded.

The [roadmap](docs/development-roadmap.md) puts the language trial next, then a usable Chrome reader with persistent learning, private reading and portable backups. Firefox follows immediately after the Chrome MVP. Complete onboarding, progress and recognition management follow for both browsers. Version 1.0 is a personal-use release. Public distribution requires a separate decision.
