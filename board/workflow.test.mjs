import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { replay, initial, issueBody } from "./domain.mts";
import {
  assigned,
  issueRef,
  contractPaths,
  validateRepo,
  fingerprint,
  marker,
} from "./contract.mts";
import { classify, metadata } from "./github.mts";

const event = (action, role = "Maintainer", extras = {}) => ({
  role,
  slug: "status",
  action,
  passed: true,
  note: "case",
  at: "2026-04-03T10:00:00Z",
  ...extras,
});
const request = event("request", "Builder"),
  assign = event("assign"),
  submit = event("submit", "Builder");
const reviewing = [...initial(), request, assign, submit];
test("One owner, two roles, corrections, same quest, review and verification", () => {
  const events = [...reviewing, event("revise"), submit, event("approve"), event("merge")];
  assert.equal(replay(events).rows.status.stage, "Merged");
  const done = [...events, event("verify")];
  assert.equal(replay(done).rows.status.stage, "Verified");
  assert.equal(replay([...done, { ...request, slug: "actions" }]).rows.actions.stage, "Requested");
});
test("An explicit decline with a reason releases the quest", () => {
  const row = replay([...reviewing, event("decline")]).rows.status;
  assert.equal(row.stage, "Open");
  assert.equal(row.owner, undefined);
});
for (const [label, tail] of Object.entries({
  "no self-review": [event("approve", "Builder")],
  "no double claim": [request],
  "no parallel hoarding": [{ ...request, slug: "actions" }],
  "no silent refusal": [event("revise", "Maintainer", { note: " " })],
  "no early verification": [event("verify")],
  "no unchecked approval": [event("approve", "Maintainer", { passed: false })],
  "no unknown quest": [event("approve", "Maintainer", { slug: "private" })],
}))
  test(label, () => assert.throws(() => replay([...reviewing, ...tail])));
const owner = "team",
  author = "dev";
const inputs = contractPaths("visibility").map((name) => readFileSync(name, "utf8"));
const q = { slug: "visibility", digest: fingerprint(inputs), brief: inputs[0] };
q.tag = marker(q);
const body = issueBody(q, "Show the denominator");
const head = "a".repeat(40),
  merge = "b".repeat(40);
const user = { login: author },
  lead = { login: owner };
const issue = {
  number: 2,
  user: lead,
  body,
  assignees: [user],
  state: "closed",
  state_reason: "completed",
  closed_at: "2026-04-03T12:06:00Z",
  closed_by: lead,
};
const pr = {
  number: 4,
  user,
  body: "Refs #2",
  base: { ref: "main" },
  head: { sha: head, repo: { full_name: "dev/fork", fork: true } },
  draft: false,
  state: "closed",
  merged_at: "2026-04-03T12:00:00Z",
  merge_commit_sha: merge,
};
const approval = { user: lead, state: "APPROVED", commit_id: head };
const run = {
  head_sha: merge,
  head_branch: "main",
  conclusion: "success",
  event: "push",
  updated_at: "2026-04-03T12:05:00Z",
  run_number: 11,
};
const attest = {
  user: lead,
  body: "Verified " + merge + "\nExpected: no percentage\nObserved: no percentage",
  created_at: "2026-04-03T12:05:30Z",
  updated_at: "2026-04-03T12:05:30Z",
};
const forkRun = { ...run, event: "pull_request", head_sha: head, head_branch: "work" };
function project({
  comments = [attest],
  forkRuns = [forkRun],
  ticket = {}, prior = [],
  pull = {},
  files = [{ filename: "modules/visibility.mts", status: "added" }],
  reviews = [approval],
  runs = [run],
  versions = inputs,
} = {}) {
  const i = { ...issue, ...ticket };
  return classify(q, owner, [...prior, i], [{ ...pr, ...pull }], (path) => {
    if (path === "issues/2/comments") return comments;
    if (path.includes("&event=pull_request")) return forkRuns;
    if (path === "issues/2") return i;
    if (path === "pulls/4/reviews") return reviews;
    if (path === "pulls/4/files") return files;
    if (path.startsWith("actions/")) return runs;
    const index = contractPaths("visibility").findIndex(
      (p) => path === "contents/" + p + "?ref=" + merge,
    );
    if (index < 0) throw Error("unexpected path");
    return {
      type: "file",
      encoding: "base64",
      content: Buffer.from(versions[index]).toString("base64"),
    };
  });
}
test("Only a public dedicated repository owned by the maintainer is supported", () => {
  validateRepo("team/psst-builders", "team");
  for (const repo of ["other/private-app", "team/psst-builders?x", "else/psst-builders"])
    assert.throws(() => validateRepo(repo, "team"));
  assert.throws(() =>
    metadata.parse({
      private: true,
      full_name: "team/psst-builders",
      fork: false,
      archived: false,
      default_branch: "main",
    }),
  );
});
test("CI ties the fork author to an open issue pinned to the exact files", () => {
  const open = { ...issue, state: "open" };
  assert.equal(assigned(open, issueRef("Refs #2"), author, owner, q), true);
  assert.equal(assigned(open, 2, "intruder", owner, q), false);
  assert.equal(assigned(open, 2, author, owner, { ...q, slug: "status" }), false);
  assert.equal(assigned(issue, 2, author, owner, q), false);
  assert.equal(assigned({ ...open, body: body + "\n" + q.tag }, 2, author, owner, q), false);
  assert.throws(() => issueRef("Refs #2\n Refs #3 "));
  assert.throws(() => issueRef("Closes #2"));
});
test("Approved plus merged plus successful main check plus later owner closure", () => {
  assert.equal(project().stage, "Verified");
  assert.equal(project({ ticket: { state: "open", closed_at: null } }).stage, "Merged");
  assert.equal(
    project({
      ticket: { state: "open", closed_at: null },
      pull: { state: "open", merged_at: null },
    }).stage,
    "Approved",
  );
  assert.equal(
    project({
      ticket: { state: "open", closed_at: null },
      pull: { state: "open", merged_at: null },
      reviews: [],
    }).stage,
    "In review",
  );
});
for (const [label, changes] of Object.entries({
  "stale revision": { reviews: [{ ...approval, commit_id: merge }] },
  "review by author": { reviews: [{ ...approval, user }] },
  "later rejection": { reviews: [approval, { ...approval, state: "CHANGES_REQUESTED" }] },
  "multiple refs": { pull: { body: "Refs #2\n  Refs #3" } },
  unassigned: { ticket: { assignees: [] } },
  "two owners": { ticket: { assignees: [user, lead] } },
  "same repository": {
    pull: { head: { sha: head, repo: { fork: false, full_name: "team/psst-builders" } } },
  },
  "mismatched contract": { versions: [inputs[0], "{}", inputs[2]] },
  "incorrect scope": { files: [{ filename: "modules/doctor.mts", status: "modified" }] },
  "missing PR checks": { forkRuns: [] },
  "wrong PR SHA": { forkRuns: [{ ...forkRun, head_sha: merge }] },
  "failed PR check": { forkRuns: [{ ...forkRun, conclusion: "failure" }] },
  "missing maintainer evidence": { comments: [] },
  "evidence from contributor": { comments: [{ ...attest, user }] },
  "stale evidence": { comments: [{ ...attest, body: attest.body.replace(merge, head) }] },
  "evidence edited after closure": {
    comments: [{ ...attest, updated_at: "2026-04-04T12:00:00Z" }],
  },
  "wrong main SHA": { runs: [{ ...run, head_sha: head }] },
  "newer failed run": { runs: [run, { ...run, run_number: 12, conclusion: "failure" }] },
  "no check": { runs: [] },
  "premature closure": { ticket: { closed_at: "2026-04-03T12:00:01Z" } },
  "third party closure": { ticket: { closed_by: user } },
  "closed without merge": { pull: { merged_at: null } },
  "old brief": { ticket: { body: body.replace(q.digest, head) } },
}))
  test("Held · " + label, () => assert.equal(project(changes).stage, "Held"));

test("A closed previous contract can coexist with the current issue",()=>{
  const previous = {...issue,number:22,body:body.replace(q.digest,head)};
  assert.equal(project({prior:[previous]}).stage,"Verified");
  assert.equal(project({prior:[{...previous,state:"open"}]}).stage,"Held");
  assert.equal(project({prior:[{...issue,number:23}]}).stage,"Held");
});
