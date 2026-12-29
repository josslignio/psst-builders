import { z } from "zod";

export const catalog = {
  status: {
    area: "CLI",
    title: "Compare two page exports",
    level: "Intermediate",
    time: "60–90 min",
  },
  visibility: {
    area: "Analytics",
    title: "Make visibility scores readable",
    level: "Starter",
    time: "30–45 min",
  },
  actions: {
    area: "Automation",
    title: "Preview the work queue",
    level: "Intermediate",
    time: "45–60 min",
  },
} as const;
export type Slug = keyof typeof catalog;
export const slugs = Object.keys(catalog) as Slug[];
export type Quest = {
  slug: Slug;
  id: string;
  brief: string;
  summary: string;
  criteria: string[];
  fixture: string;
  digest: string;
  tag: string;
};
export type Stage =
  | "Draft"
  | "Open"
  | "Requested"
  | "Assigned"
  | "Changes"
  | "In review"
  | "Approved"
  | "Merged"
  | "Verified"
  | "Held";
export type Row = {
  stage: Stage;
  owner?: string;
  issue?: number;
  pr?: number;
  reason?: string;
  commit?: string;
};
export type Snapshot = { repo: string; captured: string; rows: Record<Slug, Row> };
export type Data = {
  quests: Quest[];
  snapshot?: Snapshot;
  example: string;
  tests: string;
  guide: string;
  prTemplate: string;
};
export function issueBody(q: Quest, priority: string) {
  return [
    q.tag,
    "## Product priority",
    priority.trim(),
    q.brief.replaceAll("../fixtures/", "fixtures/"),
    "## Review contract",
    "Request assignment in this issue. Record your base SHA. Submit one fork PR with a separate line reading Refs # followed immediately by the issue number. Do not auto-close.",
    "Run node --test acceptance/" +
      q.slug +
      ".mjs and npm run check. Include a failing case and rollback. Maintainer verifies the merged revision before closing.",
  ].join("\n\n");
}

// Rehearsal only. A GitHub snapshot never reads or writes this log.
const routes = {
  open: ["Maintainer", ["Draft"], "Open", "Opened quest"],
  request: ["Builder", ["Open"], "Requested", "Requested assignment"],
  assign: ["Maintainer", ["Requested"], "Assigned", "Assigned to builder"],
  release: ["Maintainer", ["Requested", "Assigned", "Changes"], "Open", "Released assignment"],
  submit: ["Builder", ["Assigned", "Changes"], "In review", "Submitted example pull request"],
  revise: ["Maintainer", ["In review"], "Changes", "Requested changes"],
  decline: ["Maintainer", ["In review"], "Open", "Declined and reopened"],
  approve: ["Maintainer", ["In review"], "Approved", "Approved example revision"],
  merge: ["Maintainer", ["Approved"], "Merged", "Merged in sandbox"],
  verify: ["Maintainer", ["Merged"], "Verified", "Verified in sandbox"],
} as const;
export type Action = keyof typeof routes;
export type Role = "Builder" | "Maintainer";
export function allowed(stage: Stage, role: Role) {
  return (Object.keys(routes) as Action[]).filter((key) => {
    const [who, from] = routes[key];
    return who === role && (from as readonly Stage[]).includes(stage);
  });
}
export const eventSchema = z.object({
  at: z.string().datetime(),
  role: z.enum(["Builder", "Maintainer"]),
  slug: z.enum(slugs as [Slug, ...Slug[]]),
  action: z.enum(Object.keys(routes) as [Action, ...Action[]]),
  note: z.string().trim().max(1200),
  passed: z.boolean(),
});
export type Entry = z.infer<typeof eventSchema>;
export const description = (e: Entry) => routes[e.action][3];
export function replay(value: unknown) {
  const events = z.array(eventSchema).parse(value);
  const rows = Object.fromEntries(slugs.map((s) => [s, { stage: "Draft" }])) as Record<Slug, Row>;
  for (const event of events) {
    const { role, slug, action, note, passed } = event;
    const previous = rows[slug];
    if (!allowed(previous.stage, role).includes(action)) throw Error("Invalid state or role.");
    if (["revise", "decline", "open", "submit", "release"].includes(action) && !note)
      throw Error("Explain the decision first.");
    if (["submit", "approve", "merge", "verify"].includes(action) && !passed)
      throw Error("Complete the rehearsal checklist first.");
    if (action === "request" && Object.values(rows).some((r) => r.owner && r.stage !== "Verified"))
      throw Error("Finish or release your current quest first.");
    const stage = routes[action][2];
    rows[slug] = {
      stage,
      owner: stage === "Open" ? undefined : "Demo builder",
      reason: note || undefined,
    };
  }
  return { rows, events };
}
export const initial = (): Entry[] =>
  slugs.map((slug) => ({
    slug,
    role: "Maintainer",
    action: "open",
    at: new Date().toISOString(),
    passed: false,
    note: "Sample brief · " + catalog[slug].title,
  }));

export type Operation = Action | "testGood" | "testBad";
export type Proof = {
  action: Operation;
  passed: boolean;
  log: string;
  sha?: string;
  source?: string;
  diff?: string;
  cases?: { label: string; output: string }[];
};
export type StudioData = { events: Entry[]; proofs: Partial<Record<Slug, Proof>> };
export type Recording = Partial<Record<Slug, Proof[]>>;
