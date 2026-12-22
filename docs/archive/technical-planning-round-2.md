# Open Book · Language engine

All 40 round 2 recommendations accepted as starting decisions. Tool selection, performance and language accuracy still require testing.

## Word recognition

- **1–3.** Combine dictionary matches, statistical segmentation, frequency and context. Prefer natural vocabulary units, including established longer expressions. Evaluate extra models only if needed.
- **4–7.** Recognise idioms, useful fixed expressions, names, places and organisations. Keep individual characters actionable. Reconstruct sentences across harmless formatting while respecting paragraph and control boundaries.

## Pronunciation

- **8–10.** Combine word readings, contextual rules and a specialised engine. Show the best candidate with alternatives in the dictionary. Exclude uncertain assignments from automatic learning inferences and check-driven state changes. Allow deliberate choices against a selected reading.
- **11–13.** Save personal pronunciation corrections locally for the same expression, narrowing context where needed. Preserve them across updates until removed. Keep corrections separate from knowledge changes.
- **14–18.** Display natural 一 and 不 changes, conventional written third tones, contextual neutral tones and recognised combined erhua. Preserve individual character controls. Group predictable tone changes under the underlying reading. Keep distinct lexical readings separate.
- **19.** Default to Mainland Mandarin with Taiwanese alternatives where available, independent of script.

## Language resources

- **20–21.** Evaluate CC-CEDICT first for English definitions. Compare multiple local pronunciation engines on identical material. Verify licences for software and datasets before distribution.
- **22–27.** Prefer concise whole-word meanings and expandable senses. Clean formatting using deterministic rules. Supplement modern slang. Offer dictionary lookup for established letter and number slang without automatic Pinyin. Label component and character fallbacks. Start with personal pronunciation corrections and defer custom definitions.
- **28–33.** Process the original script directly with conversion only as fallback. Assist both scripts and Chinese in multilingual text. Avoid clearly Japanese content using language markers and context. Leave ordinary Arabic numbers untouched. Support rare characters wherever reliable data exists.

## Evaluation and updates

- **34–36.** Prioritise news, conversation, social media, business and economics, and messages. Test difficult examples and representative permitted passages. Establish a baseline before evaluating provisional targets of 99% overall pronunciation accuracy and 95% on ambiguous characters.
- **37–40.** Keep permanent automated tests for confirmed errors using artificial replacements for private examples. Bundle verified dictionaries with releases. Upgrade engines for measured improvements while preserving personal data. Include a hidden diagnostic view for word boundaries, readings, sources, confidence and hint decisions.
