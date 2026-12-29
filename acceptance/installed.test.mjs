import { readdirSync } from "node:fs";
import assert from "node:assert/strict";

// Every installed module has a corresponding acceptance suite. Unassigned quests are outside this run.
const modules = readdirSync(new URL("../modules/", import.meta.url));
assert.ok(modules.includes("doctor.mts"), "Keep the working reference");
for (const name of modules.sort()) {
  assert.match(name, /^[a-z]+\.mts$/);
  await import("./" + name.replace(/\.mts$/, ".mjs"));
}
