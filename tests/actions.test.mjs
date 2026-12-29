import test from "node:test";
import assert from "node:assert/strict";
import page from "../fixtures/actions.json" with { type: "json" };
import { preview } from "../modules/actions.mts";

test("ignore unrelated fields and never read a title or follow a cursor", () => {
  const row = Object.freeze({
    ...page.data[0],
    get title() { throw Error("unexpected title access"); },
  });
  const input = Object.freeze({
    ...page, data: Object.freeze([row]),
    get cursor() { throw Error("unexpected cursor access"); },
  });
  assert.deepEqual(preview(input), { ids: [row.id], more: true });
});

test("reject ambiguous routing even for rows that would be skipped", () => {
  const excluded = page.data[3];
  for (const bad of [{ id: " " }, { supersededBy: false }, { supersededBy: "" }, { status: "later" }]) {
    assert.throws(() => preview({ ...page, data: [{ ...excluded, ...bad }] }));
  }
  assert.throws(() => preview({ ...page, data: [page.data[0], { ...excluded, id: page.data[0].id }] }));
});
