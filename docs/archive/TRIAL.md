# Open Book 0.1 trial notes

> Historical trial. Paths under `results/` refer to local test output excluded from Git.

21 December 2026 · Windows · Chrome for Testing 153.0.8010.12 · disposable profiles

**Recommendation** — use Hybrid for paragraphs and keep Floating available for small type and crowded pages. Long syllables such as zhōng look compressed at ordinary website font sizes. Hover enlarges the reading. Compare with both readers before settling the typography.

## Matched sample

The [fixture](../../tests/sample.html) uses a 375 CSS pixel paragraph at 22px. Hybrid (`results/Hybrid.png`) kept every measured horizontal character position, adding vertical space. Native ruby (`results/Ruby.png`) moved 中 from the end of line one to the start of line two. The plain and ruby paragraph heights were 102 and 104 CSS pixels. Overlay (`results/Overlay.png`) preserved positions but overlapped the previous line. Floating (`results/Floating.png`) drew only on hover. Ruby is confined to the comparison fixture because it modifies the text structure.

The popup test passed repeated mode changes and body markup restoration, selected text and innerText equality, link navigation, scrolling, editable input, six feed replacements with artificial message edits, CSS zoom and browser zoom at 80%, 100% and 125%. Off preserved the final edits. The checks inspect canvas pixels and text geometry. They do not prove every individual hint is correctly aligned. A subsequent Chrome Ctrl+C and Ctrl+V test pasted all 35 characters exactly into a plain textarea while Hybrid was active. It did not test external editors.

## Live pages

The follow-up alignment check found visible Pinyin above 今, centred within two CSS pixels of the character at 80%, 100% and 125% browser zoom.

One run at 1200 × 850. Times in ms measure the synchronous Hybrid call after page load, first activation and reactivation in the same document. They exclude browser startup, script injection, toolbar interaction and compositor delay. These are observations, not a validated 300 ms end-to-end result.

| Page and local capture | First / repeat | Visible inline hints | Floating hover |
| --- | --- | --- | --- |
| Chinese Wikipedia, 中国 (`results/wiki.png`) | 64 / 52 | Yes | Yes |
| China News homepage (`results/news.png`) | 14 / 10 | No | Yes |
| BBC Chinese homepage (`results/article.png`) | 22 / 10 | Yes | Yes |
| Sina portal (`results/portal.png`) | 27 / 23 | No | Yes |
| Xiaohongshu explore (`results/red.png`) | 4 / 3 | No | Yes |
| Douyin | — | No readable Han text returned | Untested |

No layer or spacing markers remained after Off on the five measured pages. The first Sina run clipped a navigation row. Excluding lists, constrained ancestors and short link clusters from spacing restored all three rows on retest. Dense layouts can still be misclassified. Screenshots cover public pages only and stay local.

## Desktop follow-up

The Windows Desktop build passed the fixture and 100 scroll positions through 600 synthetic paragraphs. Before the fix, 19 positions showed ink over the sticky header. After checking the available space above each character, zero did. All 100 positions retained visible hints below the header. Off restored the original body markup. The 95th percentile for a two-frame scroll sample was 23 ms on the final run, including frame waits.

A translated paragraph initially left stale ink. The reader checks visible element positions every 100 ms and repaints on changes. The regression test found no stale ink 200 ms after animation completion. Brief lag during movement is still possible. A Xiaohongshu hover probe failed once during validation. Rechecking the pointer after layout changes passed a synthetic mutation test and the final live run. The table above reflects that run.

The toolbar retry (`results/toolbar.png`) passed using the unmodified dist build in a disposable Chrome for Testing profile. Selecting Hybrid from the toolbar added spacing to the sample article. Reloading cleared the hint layer. This run used the normal temporary tab grant.

## Remaining validation


- Douyin returned no readable text. Signed-in feeds, personal messaging, sustained daily browsing and both readers' comfort remain unverified. No personal profile was used.
- Existing ruby, editors, Japanese-marked blocks and vertical text are skipped. Frames, shadow trees, image text and canvas text are outside scope. Complex styles may suppress spacing. Scrolling still visits tracked text nodes, and spacing can move content.


## Reader feedback and typography

The first reader found the layout acceptable and requested slightly larger, more consistent syllables. The updated renderer uses Arial Narrow where available, with Arial and sans-serif fallbacks. It gives longer labels nearby unused space and limits their centre shift to 18% of the character width.

The same 1230 × 760 Wikipedia viewport had 116 inline labels before (`results/wiki-type-old.png`) and after (`results/wiki-type-new.png`). Median nominal size rose from 10 to 11 CSS pixels. The number allocated less than 99% of their natural text width fell from 62 to 18. Those allocated less than 70% fell from 23 to zero. Font availability, script, vocabulary density and zoom can change these results. The fixture and stress tests passed.

The separate line-wrapping issue beside Wikipedia floats remains open. Extra line height can move lines past an infobox boundary and change available width. Off restored the original line breaks in the comparison.

## Follow-up

The infobox wrapping problem described above was addressed before the 0.2 language trial. See [wrapping regression and updated results](LANGUAGE-TRIAL.md).
