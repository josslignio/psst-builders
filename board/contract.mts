import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export function contractPaths(slug: string) {
  if (!/^[a-z]+$/.test(slug)) throw Error("Invalid module path.");
  return ["quests/" + slug + ".md", "fixtures/" + slug + ".json", "acceptance/" + slug + ".mjs"];
}
export function fingerprint(parts: string[]) {
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}
export const ownerLogin = () =>
  readFileSync(".github/CODEOWNERS", "utf8").match(/^\* @([\w-]+)$/m)?.[1] ?? "";
export function validateRepo(repo: string, owner: string) {
  if (!/^[a-z0-9-]+$/i.test(owner) || repo.toLowerCase() !== owner.toLowerCase() + "/psst-builders")
    throw Error("Expected the CODEOWNER’s separate psst-builders repository.");
}
export const refs = (body?: string | null) =>
  body
    ?.split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^Refs\s+#\d+$/i.test(line)) ?? [];
export function issueRef(body?: string | null) {
  const lines = refs(body);
  if (lines.length !== 1 || !/^Refs #[1-9]\d{0,8}$/.test(lines[0]!))
    throw Error("Supply exactly one line reading Refs #<issue number>.");
  return Number(lines[0]!.slice(6));
}
export function marker(q: { slug: string; digest: string }) {
  return "<!-- builders:" + q.slug + ":" + q.digest + " -->";
}
export function matchesContract(
  body: string | null | undefined,
  q: { slug: string; digest: string },
) {
  const markers =
    body
      ?.split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith("<!-- builders:")) ?? [];
  return markers.length === 1 && markers[0] === marker(q);
}

type Assignment = {
  number: number;
  user: { login: string };
  state: string;
  pull_request?: unknown;
  assignees: { login: string }[];
  body?: string | null;
};
export function assigned(
  issue: Assignment,
  ref: number,
  author: string,
  owner: string,
  q: { slug: string; digest: string },
) {
  return (
    !!author &&
    issue.number === ref &&
    !issue.pull_request &&
    issue.state === "open" &&
    issue.user.login.toLowerCase() === owner.toLowerCase() &&
    owner.toLowerCase() !== author.toLowerCase() &&
    issue.assignees.length === 1 &&
    issue.assignees[0]?.login === author &&
    matchesContract(issue.body, q)
  );
}

// Called before dependency installation, from an immutable copy of the merge base file.
if (import.meta.main) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH!, "utf8"));
  const pr = event.pull_request;
  const owner = ownerLogin();
  const repo = process.env.GITHUB_REPOSITORY!;
  validateRepo(repo, owner);
  if (
    pr.base.ref !== "main" ||
    pr.base.repo.full_name !== repo ||
    pr.head.repo?.fork !== true ||
    pr.head.repo.full_name === repo
  )
    throw Error("Submit from a fork against main.");
  const ref = issueRef(pr.body);
  const slug = process.env.QUEST!;
  const digest = fingerprint(contractPaths(slug).map((path) => readFileSync(path, "utf8")));
  const response = await fetch("https://api.github.com/repos/" + repo + "/issues/" + ref, {
    headers: { Authorization: "Bearer " + process.env.GH_TOKEN },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (
    !response.ok ||
    !assigned((await response.json()) as Assignment, ref, pr.user.login, owner, { slug, digest })
  )
    throw Error("Check open assignment, assignee, module and brief revision.");
  console.log("Assignment checked for #" + ref);
}
