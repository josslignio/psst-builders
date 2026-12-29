import { refs, matchesContract, contractPaths, fingerprint } from "./contract.mts";
import { z } from "zod";
import { type Quest, type Row } from "./domain.mts";

const actor = z.object({ login: z.string().regex(/^[\w-]+(?:\[bot\])?$/) });
const sha = z.string().regex(/^[a-f0-9]{40}$/);
const issue = z.object({
  number: z.number().int().positive(),
  user: actor.nullable(),
  body: z.string().nullish(),
  assignees: z.array(actor),
  state: z.enum(["open", "closed"]),
  state_reason: z.string().nullish(),
  closed_at: z.string().datetime().nullable(),
  closed_by: actor.nullish(),
  pull_request: z.unknown().optional(),
});
const pull = z.object({
  number: z.number().int().positive(),
  user: actor.nullable(),
  body: z.string().nullish(),
  base: z.object({ ref: z.string() }),
  head: z.object({ sha, repo: z.object({ full_name: z.string(), fork: z.boolean() }).nullable() }),
  merged_at: z.string().datetime().nullable(),
  state: z.enum(["open", "closed"]),
  draft: z.boolean(),
  merge_commit_sha: sha.nullable(),
});
export const metadata = z.object({
  full_name: z.string(),
  private: z.literal(false),
  fork: z.literal(false),
  archived: z.literal(false),
  default_branch: z.literal("main"),
});
const review = z.object({ state: z.string(), user: actor.nullable(), commit_id: sha.nullish() });
const file = z.object({ filename: z.string(), status: z.string() });
const run = z.object({
  head_sha: sha,
  head_branch: z.string(),
  event: z.string(),
  conclusion: z.string().nullable(),
  updated_at: z.string().datetime(),
  run_number: z.number(),
});
export function classify(
  q: Quest,
  owner: string,
  issues: unknown,
  pulls: unknown,
  read: (path: string) => unknown,
): Row {
  const trusted = (x: z.infer<typeof actor> | null | undefined) =>
    x?.login.toLowerCase() === owner.toLowerCase();
  const held = (reason: string): Row => ({ stage: "Held", reason });
  const versions = z
    .array(issue)
    .parse(issues)
    .filter(
      (i) =>
        !i.pull_request && trusted(i.user) && i.body?.includes("<!-- builders:" + q.slug + ":"),
    );
  // An archived contract cannot hide a newer one. An open conflict still blocks it.
  const current = versions.filter(i=>matchesContract(i.body,q));
  const candidates = current.length && !versions.some(i=>i.state==="open" && !matchesContract(i.body,q))
    ? current : versions;
  if (!candidates.length) return { stage: "Draft" };
  if (candidates.length !== 1 || !matchesContract(candidates[0]!.body, q))
    return held("Ambiguous issue or outdated contract.");
  const i = issue.parse(read("issues/" + candidates[0]!.number));
  if (
    i.number !== candidates[0]!.number ||
    !trusted(i.user) ||
    !matchesContract(i.body, q) ||
    i.assignees.length > 1
  )
    return held("Refresh the issue, contract and single assignment.");
  const login = i.assignees[0]?.login;
  const row = { issue: i.number, owner: login };
  const blocked = (reason: string) => ({ ...held(reason), ...row });
  const matches = z
    .array(pull)
    .parse(pulls)
    .filter(
      (p) =>
        p.base.ref === "main" &&
        (p.state === "open" || p.merged_at) &&
        refs(p.body).includes("Refs #" + i.number) &&
        p.user?.login === login &&
        login,
    );
  if (matches.length > 1) return blocked("Resolve competing submissions.");
  const p = matches[0];
  if (!p)
    return i.state === "closed"
      ? blocked("Closed without a matching merge.")
      : { ...row, stage: login ? "Assigned" : "Open" };
  const ref = { ...row, pr: p.number };
  const hold = (reason: string): Row => ({ ...ref, stage: "Held", reason });
  if (
    !p.head.repo?.fork ||
    p.head.repo.full_name.toLowerCase() === owner.toLowerCase() + "/psst-builders"
  )
    return hold("Cannot prove origin in a separate fork.");
  if (!login || login !== p.user?.login || trusted(p.user) || refs(p.body).length !== 1)
    return hold("Independent review and one issue required.");
  const files = z.array(file).parse(read("pulls/" + p.number + "/files"));
  const module = "modules/" + q.slug + ".mts";
  if (
    !files.some((f) => f.filename === module) ||
    !files.every(
      (f) => f.status === "added" && [module, "tests/" + q.slug + ".test.mjs"].includes(f.filename),
    )
  )
    return hold("Files outside the assigned module.");
  const last = z
    .array(review)
    .parse(read("pulls/" + p.number + "/reviews"))
    .findLast((r) => trusted(r.user) && r.state !== "COMMENTED" && r.state !== "PENDING");
  if (!p.merged_at && i.state === "closed") return hold("Issue closed before merge.");
  if (last?.state !== "APPROVED" || last.commit_id !== p.head.sha) {
    if (p.merged_at) return hold("Missing independent approval on the merged revision.");
    return {
      ...ref,
      stage: p.draft ? "Assigned" : last?.state === "CHANGES_REQUESTED" ? "Changes" : "In review",
    };
  }
  const checks = z
    .array(run)
    .parse(read("actions/workflows/check.yml/runs?head_sha=" + p.head.sha + "&event=pull_request"))
    .filter((r) => r.head_sha === p.head.sha && r.event === "pull_request")
    .sort((a, b) => b.run_number - a.run_number);
  if (checks[0]?.conclusion !== "success") return hold("Check fork CI for the submitted revision.");
  if (!p.merged_at) return { ...ref, stage: p.draft ? "Assigned" : "Approved" };
  const commit = p.merge_commit_sha;
  if (!commit) return hold("Missing merge SHA.");
  const blob = z.object({
    type: z.literal("file"),
    encoding: z.literal("base64"),
    content: z.string(),
  });
  const inputs = contractPaths(q.slug).map((path) =>
    Buffer.from(blob.parse(read("contents/" + path + "?ref=" + commit)).content, "base64").toString(
      "utf8",
    ),
  );
  if (fingerprint(inputs) !== q.digest) return hold("Merged contract differs from this brief.");
  const latest = z
    .array(run)
    .parse(read("actions/workflows/check.yml/runs?head_sha=" + commit + "&event=push&branch=main"))
    .filter((r) => r.head_sha === commit && r.head_branch === "main" && r.event === "push")
    .sort((a, b) => b.run_number - a.run_number)[0];
  if (!latest || latest.conclusion !== "success")
    return hold("Check main CI for this exact merge.");
  if (i.state === "open")
    return { ...ref, stage: "Merged", commit, reason: "Maintainer verification pending." };
  if (
    i.state_reason !== "completed" ||
    !trusted(i.closed_by) ||
    !i.closed_at ||
    Date.parse(i.closed_at) < Math.max(Date.parse(latest.updated_at), Date.parse(p.merged_at))
  )
    return hold("Require explicit owner closure after a successful main build.");
  const comments = z
    .array(
      z.object({
        user: actor.nullable(),
        body: z.string().nullish(),
        created_at: z.string().datetime(),
        updated_at: z.string().datetime(),
      }),
    )
    .parse(read("issues/" + i.number + "/comments"));
  const attested = comments.some(
    (c) =>
      trusted(c.user) &&
      Date.parse(c.created_at) >=
        Math.max(Date.parse(latest.updated_at), Date.parse(p.merged_at!)) &&
      Date.parse(c.updated_at) <= Date.parse(i.closed_at!) &&
      c.body?.split(/\r?\n/).includes("Verified " + commit) &&
      /^Expected: \S.+/m.test(c.body) &&
      /^Observed: \S.+/m.test(c.body),
  );
  if (!attested) return hold("Missing maintainer outcome for the merge commit.");
  return { ...ref, stage: "Verified", commit };
}
