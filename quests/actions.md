# Q03 · Preview assigned work without taking it

**Decision for an operator** — See the IDs of relevant work on one result page before asking for the next page. This extension neither claims nor closes any action.

- Add only `modules/actions.mts`. Export `preview(input: unknown)`. Use [the synthetic actions list](../fixtures/actions.json) representing one page from the read-only actions endpoint.
- Return `{ids: string[], more: boolean}`. In original order include action IDs only if executor is agent, status is planned or in_progress and supersededBy is null. Copy has_more into more. Never follow cursors or return titles or customer content.
- Reject a malformed envelope, duplicate IDs, missing routing fields or unknown executor/status by throwing. Other valid statuses are new, done, declined and expired. The other executor is psst. Do not mutate the input.
- Prove the mixed page and empty, duplicate and malformed cases with `node --test acceptance/actions.mjs` then `npm run check`. Optional extra tests belong in `tests/actions.test.mjs`.
