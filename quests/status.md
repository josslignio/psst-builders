# Q01 · Which pages changed since the last export?

**Decision for a site operator** — Show which paths to inspect without reading a full sitemap. This compares two manifests. It cannot attest to the content of a live page.

- Add only `modules/status.mts`. Export `compare(before: unknown, after: unknown)`. Read [the synthetic export](../fixtures/status.json).
- Accept successful `status` exports with a 1.x contract and the same nonempty site identifier. Use the pages array. Key by path. A version change on an existing path is a change. A page in only the newer manifest is added. A missing path is removed. Ignore title, crawler statistics and timestamp differences.
- Return `{added: string[], changed: string[], removed: string[]}` sorted by path within each group. Preserve both inputs. Reject mismatched sites, bad envelopes, empty or duplicate paths and empty versions by throwing. Never fetch the paths.
- Prove identical, mixed and invalid inputs with `node --test acceptance/status.mjs` then `npm run check`. Include one example of each result. Optional extra tests belong in `tests/status.test.mjs`.
