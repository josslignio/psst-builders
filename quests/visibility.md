# Q02 · Explain a visibility number

**Decision for an agency** — Show how many answers support a number. Keep “not measured” distinct from zero.

- Add only `modules/visibility.mts`. Export `display(input: unknown): string`. Input is [one synthetic ratio](../fixtures/visibility.json), shaped like a brand’s visibility field from the brands report.
- For available data show the supplied fractional value as a percentage with one decimal and the counts, e.g. `50.0% (1/2)`. Add ` · limited` when status is limited. Preserve 0 as `0.0%`. Keep server precision even when the counts would round differently. Do not recalculate visibility from other columns.
- For not_available or not_connected with null value, show `Unavailable · <reason>`, falling back to `Unavailable` if no reason is supplied. Output plain text. Reject unknown states, unsafe counts, non-finite values and invalid ranges by throwing.
- Prove zero, unavailable, a limited sample and bad input with `node --test acceptance/visibility.mjs` then `npm run check`. Optional extra tests belong in `tests/visibility.test.mjs`.
