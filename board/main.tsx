import { useEffect, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  Activity,
  BookOpen,
  Braces,
  Check,
  ChevronDown,
  CircleCheck,
  CircleDot,
  Clipboard,
  Eye,
  FileCode2,
  GitPullRequest,
  Layers,
  LayoutGrid,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Terminal,
  UserRound,
} from "lucide-react";
import { Art } from "./Art.tsx";
import {
  allowed,
  catalog,
  description,
  initial,
  issueBody,
  replay,
  type Action,
  type Data,
  type Entry,
  type Quest,
  type Role,
  type Row,
  type Stage,
} from "./domain.mts";

import type { Recording, StudioData, Operation, Proof, Slug } from "./domain.mts";
import { File, Modal } from "./Shared.tsx";
import { Community } from "./Community.tsx";
import { missions } from "./missions.mts";
import { UsersRound, CodeXml } from "lucide-react";

type Demo = {
  Studio: ComponentType<{
    row: Row;
    role: Role;
    swap: () => void;
    proof?: Proof;
    run: (action: Operation, note: string) => void;
    busy: boolean;
  }>;
  Playback: ComponentType<{ history: Proof[] }>;
  run: (slug: Slug, role: Role, action: Operation, note: string) => Promise<StudioData>;
};
const data: Data & { studio?: StudioData; recording?: Recording } = JSON.parse(
  document.getElementById("payload")!.textContent!,
);
const live = data.snapshot;
const recording = location.hash === "#practice" ? undefined : data.recording;
const studio = !data.recording ? data.studio : recording ? data.studio : undefined;
const localMode = !!studio && !recording;
const labelEvent = (e: Entry) =>
  studio
    ? description(e)
        .replace("example pull request", "revision")
        .replace("in sandbox", "in local Git")
    : description(e);
const changeMode = () => {
  location.hash = recording ? "practice" : "results";
  location.reload();
};

const base = live ? "https://github.com/" + live.repo : "";
const storage = "psst:builders:v1:" + data.quests.map((q) => q.digest).join(".");
const icons = { status: Terminal, visibility: Eye, actions: Layers };
const tabs = ["Quest board", "My work", "Reviews", "Activity"] as const;
type Page = (typeof tabs)[number];
const navIcons = [LayoutGrid, UserRound, GitPullRequest, Activity];
const reviewStages: Stage[] = ["Requested", "In review", "Approved", "Merged", "Held"];
const labels: Record<Action, string> = {
  open: "Open quest",
  request: "Request assignment",
  assign: "Assign to builder",
  release: "Release assignment",
  submit: "Submit example PR",
  revise: "Request changes",
  decline: "Decline PR",
  approve: "Approve revision",
  merge: "Merge in sandbox",
  verify: "Verify delivery",
};
const prompt: Partial<Record<Action, string>> = {
  submit: "Describe the result, failing case and rollback.",
  revise: "What should the builder change?",
  release: "Why release this assignment?",
  decline: "Why is this submission being declined?",
};
const checklist: Partial<Record<Action, string>> = {
  submit: "I rehearsed the positive and negative cases.",
  approve: "I checked the assigned files, test results and latest revision.",
  merge: "I checked that the approved revision is unchanged.",
  verify: "I checked the merged example and its expected output.",
};
function load() {
  if (studio) return { state: replay(studio.events), warning: "" };
  if (live) return { state: { events: [] as Entry[], rows: live.rows }, warning: "" };
  try {
    const raw = localStorage.getItem(storage);
    return { state: replay(raw ? JSON.parse(raw) : initial()), warning: "" };
  } catch {
    return {
      state: replay(initial()),
      warning: "Saved rehearsal unavailable. Reset to start saving again.",
    };
  }
}
const start = load();
const fmt = (at: string) =>
  new Date(at).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
function Copy({ value, label = "Copy" }: { value: string; label?: string }) {
  const [result, set] = useState("");
  return (
    <button
      className="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set("Copied");
        } catch {
          set("Select text to copy");
        }
        setTimeout(() => set(""), 2000);
      }}
    >
      {result === "Copied" ? <Check /> : <Clipboard />}
      {result || label}
    </button>
  );
}
function Badge({ stage }: { stage: Stage }) {
  return (
    <span
      className={
        "badge " +
        (stage === "Open" || stage === "Verified"
          ? "ok"
          : stage === "Held" || stage === "Changes"
            ? "warn"
            : "")
      }
    >
      <i />
      {!live && stage === "Verified"
        ? studio
          ? "Verified · Git"
          : "Verified · Simulation"
        : stage}
    </span>
  );
}
function Mark({ q }: { q: Quest }) {
  const Icon = icons[q.slug];
  return (
    <span className={"mark " + q.slug}>
      <Icon />
    </span>
  );
}
function GithubLinks({ q, row }: { q: Quest; row: Row }) {
  if (!live) return null;
  return (
    <div className="stack">
      <div className="actions">
        {row.issue && (
          <a
            className="primary"
            href={base + "/issues/" + row.issue}
            target="_blank"
            rel="noreferrer"
          >
            Issue #{row.issue}
            <ArrowUpRight />
          </a>
        )}
        {row.pr && (
          <a className="secondary" href={base + "/pull/" + row.pr} target="_blank" rel="noreferrer">
            PR #{row.pr}
            <ArrowUpRight />
          </a>
        )}
        {row.commit && (
          <a
            className="secondary"
            href={base + "/commit/" + row.commit}
            target="_blank"
            rel="noreferrer"
          >
            Merge {row.commit.slice(0, 7)}
            <ArrowUpRight />
          </a>
        )}
        <a
          className="secondary"
          href={base + "/blob/main/quests/" + q.slug + ".md"}
          target="_blank"
          rel="noreferrer"
        >
          Contract
          <ArrowUpRight />
        </a>
      </div>
      <small>
        Request assignment, review and verify in GitHub. Refresh the export to see later decisions.
      </small>
    </div>
  );
}
function Rehearse({
  role,
  swap,
  row,
  act,
}: {
  role: Role;
  swap: () => void;
  row: Row;
  act: (a: Action, n: string, ok: boolean) => void;
}) {
  const choices = allowed(row.stage, role);
  const [action, choose] = useState<Action | undefined>(choices[0]);
  const [note, edit] = useState("");
  const [ok, tick] = useState(false);
  if (row.stage === "Verified")
    return (
      <p className="callout">Rehearsal complete. Nothing has been published or merged on GitHub.</p>
    );
  if (!action)
    return (
      <div className="callout">
        Next step with the {role === "Builder" ? "maintainer" : "builder"}.{" "}
        <button className="link" onClick={swap}>
          Switch role <ArrowRight />
        </button>
      </div>
    );
  return (
    <div className="stack callout">
      <small>Sandbox · {role} · No GitHub writes or actual CI runs</small>
      {choices[0] === "release" && (
        <div>
          Waiting for the builder.{" "}
          <button className="link" onClick={swap}>
            Switch role <ArrowRight />
          </button>
        </div>
      )}
      {choices.length > 1 && (
        <label>
          Decision
          <select
            value={action}
            onChange={(e) => {
              choose(e.target.value as Action);
              edit("");
              tick(false);
            }}
          >
            {choices.map((a) => (
              <option key={a} value={a}>
                {labels[a]}
              </option>
            ))}
          </select>
        </label>
      )}
      {prompt[action] && (
        <label>
          {prompt[action]}
          <textarea value={note} maxLength={1200} onChange={(e) => edit(e.target.value)} />
        </label>
      )}
      {checklist[action] && (
        <label className="check">
          <input type="checkbox" checked={ok} onChange={(e) => tick(e.target.checked)} />
          {checklist[action]}
        </label>
      )}
      <button
        className="primary"
        disabled={(!!prompt[action] && !note.trim()) || (!!checklist[action] && !ok)}
        onClick={() => act(action, note.trim(), ok)}
      >
        {labels[action]}
        <ArrowRight />
      </button>
    </div>
  );
}
function Brief({ q, row }: { q: Quest; row: Row }) {
  const [priority, set] = useState(q.summary);
  const body = issueBody(q, priority);
  const params = new URLSearchParams({ title: "[" + q.id + "] " + catalog[q.slug].title, body });
  return (
    <details>
      <summary>Maintainer · Prepare GitHub issue</summary>
      <div className="stack">
        <p>
          Write the product outcome here. Changes to scope require a new contract and tests before
          assignment.
        </p>
        <label>
          Priority from the product lead
          <textarea maxLength={600} value={priority} onChange={(e) => set(e.target.value)} />
        </label>
        <pre>{body}</pre>
        {priority.trim() && (
          <div className="actions">
            <Copy value={body} label="Copy issue" />
            <File value={body} name={q.id + "-issue.md"} />
            {live && row.stage === "Draft" && (
              <a
                className="primary"
                target="_blank"
                rel="noreferrer"
                href={base + "/issues/new?" + params}
              >
                Draft in GitHub <ArrowUpRight />
              </a>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
const fields = [
  ["title", "User outcome", "Show which pages were removed"],
  ["slug", "Proposed module · lowercase letters", "removed"],
  ["source", "Read-only input", "Two synthetic CLI exports from the same site"],
  [
    "positive",
    "Positive case · input and expected output",
    '/a present before, absent after → ["/a"]',
  ],
  ["negative", "Negative case · expected failure", "Mismatched sites → reject both files"],
  ["boundary", "Out of scope", "No network calls or changes to live pages"],
] as const;
function Proposal() {
  const [values, set] = useState<Record<string, string>>({});
  const slug = values.slug?.trim() ?? "";
  const valid = /^[a-z]+$/.test(slug) && slug !== "doctor" && !Object.hasOwn(catalog, slug);
  const ready =
    valid &&
    fields.every(([name]) => values[name]?.trim()) &&
    !Object.values(values).some((s) => s.includes("<!--"));
  const title = "[Proposal] " + values.title;
  const text = [
    "# " + title,
    "Product review required. Do not assign until the maintainer has committed the contract and tests.",
    "## Input",
    values.source,
    "## Must pass",
    values.positive,
    "## Must reject",
    values.negative,
    "## Out of scope",
    values.boundary,
    "## Maintainer checklist",
    "- [ ] Check existing tools and contracts first.\n- [ ] Add quests/" +
      slug +
      ".md, fixtures/" +
      slug +
      ".json and acceptance/" +
      slug +
      ".mjs.\n- [ ] Register the card. Check a correct implementation and an incorrect one in isolation.\n- [ ] Approve the scope and open the pinned quest issue for modules/" +
      slug +
      ".mts.",
  ].join("\n\n");
  return (
    <>
      <h2>Propose a quest</h2>
      <p>
        Start from a product priority. Use synthetic examples. This draft is never submitted
        automatically.
      </p>
      {fields.map(([name, label, example]) => (
        <label key={name}>
          {label}
          <input
            type="text"
            maxLength={name === "slug" ? 24 : name === "title" ? 85 : 220}
            placeholder={example}
            value={values[name] ?? ""}
            onChange={(e) => set({ ...values, [name]: e.target.value })}
          />
        </label>
      ))}
      {slug && !valid && <small>Pick a new module name using a–z.</small>}
      {ready ? (
        <>
          <pre>{text}</pre>
          <div className="actions">
            <Copy value={text} label="Copy proposal" />
            <File value={text} name={slug + "-proposal.md"} />
            {live && (
              <a
                className="primary"
                href={base + "/issues/new?" + new URLSearchParams({ title, body: text })}
                target="_blank"
                rel="noreferrer"
              >
                Draft in GitHub <ArrowUpRight />
              </a>
            )}
          </div>
        </>
      ) : (
        <small>Complete all six fields to export the proposal.</small>
      )}
    </>
  );
}
function historyReplace(track: string) {
  const hash = "#" + track;
  try {
    window.history.replaceState(null, "", hash);
  } catch {
    location.hash = hash;
  }
}
function App({ demo }: { demo?: Demo }) {
  const [community, chooseCommunity] = useState(location.hash === "#community" || (!!live && !location.hash));
  const Studio = demo?.Studio,
    Playback = demo?.Playback;
  function switchTrack(next: boolean) {
    if (busy) return;
    chooseCommunity(next);
    go(tabs[0]);
    filterBy("All");
    fail("");
    show(null);
    historyReplace(
      next ? "community" : recording ? "results" : data.recording ? "practice" : "code",
    );
  }

  const [state, setState] = useState(start.state);
  const [proofs, results] = useState(studio?.proofs ?? {});
  const [busy, pending] = useState(false);
  async function advance(action: Operation, note: string) {
    if (!selected || busy || !localMode) return;
    pending(true);
    fail("");
    try {
      const payload = await demo!.run(selected.slug, role, action, note);
      setState(replay(payload.events));
      results(payload.proofs);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not read local Git state.");
    } finally {
      pending(false);
    }
  }
  const [problem, warn] = useState(start.warning);
  const [page, go] = useState<Page>(tabs[0]);
  const [filter, filterBy] = useState("All");
  const [role, as] = useState<Role>("Builder");
  const [login, identify] = useState("");
  const [dark, theme] = useState(false);
  const [panel, show] = useState<Quest | "Guide" | "Example" | "Reset" | "Proposal" | null>(null);
  const [error, fail] = useState("");
  const { rows, events } = state;
  const swap = () => {
    fail("");
    as(role === "Builder" ? "Maintainer" : "Builder");
  };
  const close = () => {
    show(null);
    fail("");
  };
  const review = (q: Quest) => reviewStages.includes(rows[q.slug].stage);
  const mine = (q: Quest) =>
    rows[q.slug].owner?.toLowerCase() === (live ? login.trim().toLowerCase() : "demo builder");
  const match = (q: Quest) => {
    if (page === "Reviews") return recording ? true : review(q);
    if (page === "My work") return mine(q);
    if (page === "Activity") return true;
    const stage = rows[q.slug].stage;
    return (
      filter === "All" ||
      stage === filter ||
      (filter === "In progress" && !["Open", "Draft", "Verified", "Held"].includes(stage))
    );
  };
  const visible = data.quests.filter(match);
  const decisions = recording && page === "Reviews";
  const history = decisions
    ? events.filter((e) => ["approve", "decline", "revise", "merge", "verify"].includes(e.action))
    : events;
  const verified = data.quests.filter((q) => rows[q.slug].stage === "Verified").length;
  const selected = typeof panel === "object" && panel;
  const row = selected ? rows[selected.slug] : undefined;
  function save(next: Entry[], reset = false) {
    if (live) return;
    try {
      const updated = replay(next);
      setState(updated);
      fail("");
      if (!problem || reset) {
        try {
          localStorage.setItem(storage, JSON.stringify(updated.events));
          warn("");
        } catch {
          warn("Session only. Browser storage unavailable.");
        }
      }
    } catch (e) {
      fail(e instanceof Error ? e.message : "Action unavailable.");
    }
  }
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <>
      <header>
        <div className="wrap top">
          <button
            className="brand"
            onClick={() => {
              go(tabs[0]);
              filterBy("All");
            }}
          >
            <b>
              psst<span>.</span>
            </b>
            <i />
            Builders
          </button>
          <nav>
            {tabs.map((tab, i) => {
              if (!community && recording && i === 1) return null;
              const Icon = navIcons[i]!;
              return (
                <button
                  key={tab}
                  aria-current={page === tab ? "page" : undefined}
                  onClick={() => {
                    go(tab);
                    filterBy("All");
                  }}
                >
                  <Icon />
                  {!community && recording && i === 2 ? "Review log" : tab}
                  {!community && i === 2 && data.quests.some(review) && (
                    <sup>{data.quests.filter(review).length}</sup>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="right">
            <button aria-label="Switch theme" className="icon" onClick={() => theme(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
            {!community && recording ? (
              <button className="secondary" onClick={changeMode}>
                Try workflow <ArrowRight />
              </button>
            ) : !community && live ? (
              <a href={base} className="secondary">
                GitHub <ArrowUpRight />
              </a>
            ) : (
              <label className="role">
                <span>{role[0]}</span>
                {community && role === "Builder" ? "Contributor" : role}
                <ChevronDown />
                <select aria-label="Sandbox role" value={role} onChange={swap}>
                  <option value="Builder">{community ? "Contributor" : "Builder"}</option>
                  <option>Maintainer</option>
                </select>
              </label>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="meta">
          <span>
            <CircleDot />
            {community
              ? "Community workshop · Local drafts"
              : live
                ? "GitHub snapshot · " + fmt(live.captured)
                : recording
                  ? "Local Git · Recorded run"
                  : studio
                    ? "Local Git · Live tests"
                    : "Local sandbox"}{" "}
            {community || live || recording ? "" : "· " + role + " view"}
          </span>
          <div>
            {!community && (
              <>
                <button className="link" onClick={() => show("Proposal")}>
                  <Plus />
                  Propose a quest
                </button>
                {data.recording && !recording && (
                  <button className="link" onClick={changeMode}>
                    Back to results
                  </button>
                )}
                {!live && !studio && (
                  <button className="link" onClick={() => show("Reset")}>
                    <RotateCcw />
                    Reset
                  </button>
                )}
                <button className="link" onClick={() => show("Guide")}>
                  <BookOpen />
                  Contributor guide
                </button>
              </>
            )}
            {community && <span>Only use public examples · No automatic posts</span>}
          </div>
        </div>
        {!community && problem && <p role="alert">{problem}</p>}
        {page === tabs[0] && (
          <section className="hero">
            <Art />
            <div className="heroText">
              <div className="kicker">
                <span />
                PSST BUILDERS <em>/</em> {missions.length + data.quests.length} QUESTS
              </div>
              <h1>
                {community ? "Contribute to PSST" : "Build on PSST"}
                <span>.</span>
              </h1>
              <p>
                {community
                  ? "Research a source, draft a useful answer or check a page. Choose a channel and prepare your evidence for review."
                  : recording
                    ? "Explore three tested extensions or take on a community quest. Writers, researchers and reviewers can contribute without code."
                    : "Build a tool, check a claim or write a useful guide. Find a quest that fits your skills and see how your work will be reviewed."}
              </p>
              <div className="actions">
                <button
                  className="lime"
                  onClick={() => {
                    if (!community) switchTrack(true);
                    requestAnimationFrame(() =>
                      document.getElementById("tracks")?.scrollIntoView({ block: "start" }),
                    );
                  }}
                >
                  <UsersRound /> {community ? "Browse missions" : "Find a no-code quest"}{" "}
                  <ArrowRight />
                </button>
                {!community && (
                  <button
                    onClick={() =>
                      show(studio ? data.quests.find((q) => q.slug === "visibility")! : "Example")
                    }
                    className="heroLink"
                  >
                    <FileCode2 />
                    {recording
                      ? "Replay a delivery"
                      : studio
                        ? "Start visibility quest"
                        : "Explore an example"}
                    <ArrowUpRight />
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
        <div id="tracks" className="tracks" role="group" aria-label="Contribution track">
          <button disabled={busy} aria-pressed={community} onClick={() => switchTrack(true)}>
            <UsersRound /> Community <span>{missions.length}</span>
          </button>
          <button disabled={busy} aria-pressed={!community} onClick={() => switchTrack(false)}>
            <CodeXml /> Developers <span>{data.quests.length}</span>
          </button>
        </div>
        {community ? (
          <Community
            role={role}
            view={
              page === "My work"
                ? "mine"
                : page === "Reviews"
                  ? "reviews"
                  : page === "Activity"
                    ? "activity"
                    : "board"
            }
          />
        ) : (
          <>
            <div className="title">
              <h2>
                {page === "Quest board" ? "Quests" : decisions ? "Review log" : page}
                <span>
                  {page === "Activity" || decisions
                    ? live
                      ? data.quests.length
                      : history.length
                    : visible.length}
                </span>
              </h2>
              {page === tabs[0] && recording && (
                <span className="evidenceCount">
                  <CircleCheck /> {verified} local merges verified
                </span>
              )}
              {page === tabs[0] && !recording && (
                <div className="filters">
                  {["All", "Open", "In progress", "Verified"].map((f) => (
                    <button key={f} aria-pressed={filter === f} onClick={() => filterBy(f)}>
                      {f}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {page === "My work" && live && (
              <label>
                GitHub username
                <input type="text" value={login} onChange={(e) => identify(e.target.value)} />
              </label>
            )}
            {page === "Reviews" && !recording && (
              <p>
                Assignment requests, submitted work, exceptions and merges awaiting verification.
              </p>
            )}
            {(page === "Activity" || decisions) && !live ? (
              <div className="feed">
                {history
                  .slice()
                  .reverse()
                  .map((e, i) => (
                    <button
                      key={i}
                      onClick={() => show(data.quests.find((q) => q.slug === e.slug)!)}
                    >
                      <CircleCheck />
                      <span>
                        <strong>
                          {labelEvent(e)} · {catalog[e.slug].title}
                        </strong>
                        <small>
                          {e.role} · {e.note || (studio ? "Local Git" : "Rehearsal")}
                        </small>
                      </span>
                      <time>{fmt(e.at)}</time>
                    </button>
                  ))}
              </div>
            ) : (
              <div className="cards">
                {visible.map((q) => {
                  const c = catalog[q.slug],
                    r = rows[q.slug];
                  return (
                    <button key={q.slug} className="card" onClick={() => show(q)}>
                      <div className="split">
                        <Mark q={q} />
                        <Badge stage={r.stage} />
                      </div>
                      <div className="eyebrow">
                        {q.id} <span>/</span> {c.area}
                      </div>
                      <h3>{c.title}</h3>
                      <p>{q.summary}</p>
                      <div className="foot">
                        <span>
                          {recording ? "View evidence" : r.owner ? "@" + r.owner : c.level}
                        </span>
                        <i />
                        {recording ? <code>{proofs[q.slug]?.sha?.slice(0, 8)}</code> : c.time}
                        <ArrowUpRight />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            {!visible.length && page !== "Activity" && (
              <div className="empty">
                <Braces />
                <h3>
                  {page === "Reviews"
                    ? "Nothing waiting for review"
                    : page === "My work"
                      ? "No quests assigned yet"
                      : "No quests in this view"}
                </h3>
                <button
                  className="link"
                  onClick={() => {
                    go(tabs[0]);
                    filterBy("All");
                  }}
                >
                  View all quests <ArrowRight />
                </button>
              </div>
            )}
            <footer>
              <span>
                {live
                  ? "Read-only export · Decisions stay on GitHub"
                  : studio
                    ? "Isolated Git repository · Controlled samples · No production access"
                    : "Simulation only · No GitHub or client access"}
              </span>
              <span>
                {verified} of {data.quests.length} verified{" "}
                {live ? "in Builders" : studio ? "in local Git" : "in sandbox"}
              </span>
            </footer>
          </>
        )}
      </main>
      {panel && (
        <Modal
          title={selected ? selected.id + " / " + catalog[selected.slug].area : String(panel)}
          close={close}
        >
          {selected && row && (
            <>
              <div className="split">
                <Mark q={selected} />
                <Badge stage={row.stage} />
              </div>
              <h2>{catalog[selected.slug].title}</h2>
              {!recording && <p>{selected.summary}</p>}
              {!recording && row.stage !== "Open" && row.reason && (
                <p className="decision">{row.reason}</p>
              )}
              {error && <p role="alert">{error}</p>}
              {Playback && recording && recording[selected.slug] ? (
                <Playback history={recording[selected.slug]!} />
              ) : Studio && localMode ? (
                <Studio
                  key={row.stage + role}
                  role={role}
                  swap={swap}
                  row={row}
                  proof={proofs[selected.slug]}
                  busy={busy}
                  run={advance}
                />
              ) : live ? (
                <GithubLinks q={selected} row={row} />
              ) : (
                <Rehearse
                  key={row.stage + role}
                  role={role}
                  row={row}
                  swap={swap}
                  act={(action, note, passed) =>
                    save([
                      ...events,
                      {
                        action,
                        role,
                        slug: selected.slug,
                        at: new Date().toISOString(),
                        note,
                        passed,
                      },
                    ])
                  }
                />
              )}
              <h3>Acceptance criteria</h3>
              <ol>
                {selected.criteria.map((s) => (
                  <li key={s}>{s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replaceAll("`", "")}</li>
                ))}
              </ol>
              <div className="actions">
                <File name={selected.slug + ".json"} value={selected.fixture} />
                <File name={selected.slug + ".md"} value={selected.brief} />
              </div>
              <details>
                <summary>Run the checks</summary>
                <p>Node 24 · The first test will fail until the module exists.</p>
                <pre>
                  {"npm ci --ignore-scripts\nnode --test acceptance/" +
                    selected.slug +
                    ".mjs\nnpm run check"}
                </pre>
                <Copy
                  value={"node --test acceptance/" + selected.slug + ".mjs && npm run check"}
                  label="Copy checks"
                />
              </details>
              <details>
                <summary>Pull request template</summary>
                <pre>{data.prTemplate.replace("Refs #", "Refs #" + (row.issue ?? "<issue>"))}</pre>
                <Copy
                  value={data.prTemplate.replace("Refs #", "Refs #" + (row.issue ?? "<issue>"))}
                />
              </details>
              <Brief q={selected} row={row} />
              {!live && (
                <details>
                  <summary>Decision history</summary>
                  {events
                    .filter((e) => e.slug === selected.slug)
                    .map((e, i) => (
                      <p key={i}>
                        {fmt(e.at)} · {e.role} · {labelEvent(e)}
                        <br />
                        {e.note}
                      </p>
                    ))}
                </details>
              )}
            </>
          )}
          {panel === "Proposal" && <Proposal />}
          {panel === "Guide" && (
            <>
              <h2>How it works</h2>
              <p className="callout">
                {live
                  ? "A dated export. All real decisions take place in GitHub."
                  : recording
                    ? "Recorded output from three trusted sample branches in an isolated local Git repository. Select a card to inspect the revisions, diffs and test results. Try workflow opens a separate offline rehearsal."
                    : studio
                      ? "This local studio tests controlled examples. Request a quest, switch roles to assign it, compare both revisions and review the changes before merging in local Git. No changes reach PSST or GitHub."
                      : "Local rehearsal. Switch roles to rehearse both sides. Checkboxes simulate decisions. Run the repository tests for real evidence."}
              </p>
              {data.guide
                .split("\n")
                .slice(1)
                .filter(Boolean)
                .map((s) => (
                  <p key={s}>{s}</p>
                ))}
              <button className="primary" onClick={() => show("Example")}>
                Explore the example
                <ArrowRight />
              </button>
            </>
          )}
          {panel === "Example" && (
            <>
              <h2>Read a CLI diagnostic</h2>
              <p>
                A successful installation check can still report zero pages. This reference module
                preserves the distinction.
              </p>
              <pre>{data.example}</pre>
              <div className="actions">
                <File value={data.example} name="doctor.mts" />
                <File value={data.tests} name="doctor.mjs" />
              </div>
              <details>
                <summary>Reference tests</summary>
                <pre>{data.tests}</pre>
              </details>
            </>
          )}
          {panel === "Reset" && (
            <>
              <h2>Reset the sandbox?</h2>
              <p>
                This clears the rehearsal history on this browser and returns all three sample
                quests to Open.
              </p>
              <div className="actions">
                <button className="secondary" onClick={close}>
                  Cancel
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    save(initial(), true);
                    as("Builder");
                    go(tabs[0]);
                    filterBy("All");
                    close();
                  }}
                >
                  Reset sandbox
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
export function mount(demo?: Demo) {
  createRoot(document.getElementById("root")!).render(<App demo={demo} />);
}
