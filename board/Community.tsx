import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  BriefcaseBusiness,
  Check,
  CircleCheck,
  Clock,
  CodeXml,
  Globe,
  MessagesSquare,
  Search,
  UserRound,
  Video,
} from "lucide-react";
import { z } from "zod";
import { Modal, File } from "./Shared.tsx";
import {
  containsSecret,
  missions,
  validProfile,
  unchanged,
  validateEvidence,
  type Mission,
} from "./missions.mts";
import type { Role } from "./domain.mts";

const channels = [...new Set(missions.map((m) => m.channel))];
const areas = [...new Set(missions.map((m) => m.area))];
const icons: Record<string, typeof Globe> = {
  Medium: BookOpenText,
  Reddit: MessagesSquare,
  DEV: CodeXml,
  YouTube: Video,
  LinkedIn: BriefcaseBusiness,
};
const examples: Record<string, string> = {
  Medium: "https://medium.com/@username",
  Reddit: "https://www.reddit.com/user/username/",
  DEV: "https://dev.to/username",
  YouTube: "https://youtube.com/@username",
  LinkedIn: "https://www.linkedin.com/in/username/",
  Web: "https://example.org/about",
};
const stages = ["Open", "Draft", "In review", "Changes", "Accepted"] as const;
const evidence = z.object({
  source: z.string(),
  draft: z.string(),
  disclosure: z.string(),
  profile: z.string(),
});
const schema = z.object({
  profiles: z.record(z.string(), z.string()),
  events: z.array(
    z.object({
      slug: z.string(),
      at: z.iso.datetime(),
      stage: z.enum(stages).exclude(["Open"]),
      proof: evidence.optional(),
      note: z.string(),
    }),
  ),
});
type Data = z.infer<typeof schema>;
type Entry = Data["events"][number];
type View = "board" | "mine" | "reviews" | "activity";
const headings = {
  board: "Community quests",
  mine: "My work",
  reviews: "Reviews",
  activity: "Activity",
};
const actions = {
  Draft: "Saved draft",
  "In review": "Submitted for review",
  Changes: "Requested changes",
  Accepted: "Accepted draft",
};
const actor = (e: Entry) =>
  e.stage === "Changes" || e.stage === "Accepted" ? "Maintainer" : "Builder";
const storage = "psst:builders:community:v1";
const initial: Data = { profiles: {}, events: [] };

function load() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(storage);
    const data = raw ? schema.parse(JSON.parse(raw)) : initial;
    return { data, raw, warning: "" };
  } catch {
    return {
      data: initial,
      raw,
      warning: "Saved data unavailable. Changes stay in memory until you leave this view.",
    };
  }
}

function Status({ mission, stage }: { mission: Mission; stage: (typeof stages)[number] }) {
  const Icon = icons[mission.channel] ?? Globe;
  return (
    <div className="split">
      <span className="mark" data-channel={mission.channel}>
        <Icon />
      </span>
      <span
        className={
          "badge " +
          (stage === "Changes" ? "warn" : stage === "Open" || stage === "Accepted" ? "ok" : "")
        }
      >
        <i />
        {stage === "Changes" ? "Changes requested" : stage}
      </span>
    </div>
  );
}

function Profiles({
  profiles,
  save,
}: {
  profiles: Data["profiles"];
  save: (values: Data["profiles"]) => void;
}) {
  const [links, edit] = useState(profiles);
  const bad = channels.filter(
    (c) => links[c] && (!validProfile(c, links[c]!) || containsSecret(links[c]!)),
  );
  return (
    <>
      <h2>My profiles</h2>
      <p>
        Save public links for future drafts in this browser. Leave a field blank to forget it.
        Existing submissions keep their original links.
      </p>
      <small>
        We never sign in, verify accounts or publish on your behalf. Use clean URLs without tokens
        or tracking parameters.
      </small>
      {channels.map((c) => (
        <label key={c}>
          {c}
          <input
            type="text"
            inputMode="url"
            autoComplete="off"
            maxLength={500}
            placeholder={examples[c]}
            value={links[c] ?? ""}
            onChange={(e) => edit({ ...links, [c]: e.target.value.trim() })}
            aria-invalid={bad.includes(c)}
          />
          {bad.includes(c) && (
            <small>
              Use a public {c} profile URL like {examples[c]}.
            </small>
          )}
        </label>
      ))}
      <button className="primary" disabled={!!bad.length} onClick={() => save(links)}>
        Save profiles <Check />
      </button>
    </>
  );
}

function Detail({
  m,
  role,
  history,
  profile,
  record,
}: {
  m: Mission;
  role: Role;
  history: Entry[];
  profile: string;
  record: (entry: Entry) => void;
}) {
  const stage = history.at(-1)?.stage ?? "Open";
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (history.length) notice.current?.focus();
  }, []);
  const proof = history.findLast((e) => e.proof)?.proof;
  const revision = history.filter((e) => e.stage === "In review").length;
  const [input, edit] = useState(proof ?? { profile, source: "", draft: "", disclosure: "" });
  const [note, write] = useState("");
  const [errors, report] = useState<string[]>([]);
  const [checked, tick] = useState<string[]>([]);
  const writing = role === "Builder" && stage !== "In review" && stage !== "Accepted";
  const reviewing = role === "Maintainer" && stage === "In review";
  const feedback = history.findLast((e) => e.stage === "Changes")?.note;
  const complete = checked.length === m.criteria.length;
  const entry = (stage: Entry["stage"]) => ({
    slug: m.slug,
    at: new Date().toISOString(),
    stage,
    note: note.trim(),
  });
  function submit(saveDraft: boolean) {
    const fields = {
      profile: input.profile.trim(),
      draft: input.draft.trim(),
      source: input.source.trim(),
      disclosure: input.disclosure.trim(),
    };
    const problems = validateEvidence(m, fields, saveDraft);
    if (
      !saveDraft &&
      history.some((e) => e.stage === "In review" && e.proof && unchanged(e.proof, fields))
    )
      problems.push("Update the evidence to address the requested changes.");
    if (!saveDraft && !complete) problems.push("Confirm each acceptance criterion.");
    if (problems.length) return report(problems);
    report([]);
    record({ ...entry(saveDraft ? "Draft" : "In review"), proof: fields });
  }
  const checklist = (
    <fieldset className="stack">
      <legend>{reviewing ? "Check the submission independently" : "Acceptance criteria"}</legend>
      {m.criteria.map((c) => (
        <label key={c} className="check">
          <input
            type="checkbox"
            checked={checked.includes(c)}
            onChange={(e) =>
              tick(e.target.checked ? [...checked, c] : checked.filter((item) => item !== c))
            }
          />
          {c}
        </label>
      ))}
    </fieldset>
  );
  return (
    <>
      <Status mission={m} stage={stage} />
      <h2>{m.title}</h2>
      <p>{m.summary}</p>
      <div ref={notice} tabIndex={-1} role="status" className="callout">
        {stage === "Accepted"
          ? "Draft accepted locally. Publication requires a separate decision."
          : stage === "In review"
            ? reviewing
              ? "Review the source, draft and disclosure before deciding."
              : "Submitted locally. Close this panel and switch to Maintainer to review it."
            : !writing
              ? "A builder can submit a draft for review."
              : stage === "Draft"
                ? "Draft saved locally. Return to My work to continue."
                : "Prepare a private draft. Nothing is posted or sent automatically."}
      </div>
      {feedback && stage !== "Accepted" && (
        <p className="decision">
          <strong>Last change request</strong>
          <br />
          {feedback}
        </p>
      )}
      <h3>How to complete this quest</h3>
      <ol>
        {m.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <details>
        <summary>See an example</summary>
        <p>{m.example}</p>
      </details>
      {writing ? (
        <>
          <h3>Your evidence</h3>
          <small>
            Use public sources and synthetic examples only. Keep passwords, tokens and client data
            out of every field.
          </small>
          <label>
            {m.channel} profile URL{m.channel === "Web" && " (optional)"}
            <input
              type="text"
              inputMode="url"
              autoComplete="off"
              maxLength={500}
              placeholder={examples[m.channel]}
              value={input.profile}
              onChange={(e) => edit({ ...input, profile: e.target.value })}
            />
          </label>
          <label>
            Public source URL
            <input
              type="text"
              inputMode="url"
              autoComplete="off"
              maxLength={1500}
              placeholder="https://"
              value={input.source}
              onChange={(e) => edit({ ...input, source: e.target.value })}
            />
          </label>
          <label>
            Your draft
            <textarea
              rows={6}
              maxLength={16000}
              placeholder="Write your own draft in at least 40 characters."
              value={input.draft}
              onChange={(e) => edit({ ...input, draft: e.target.value })}
            />
          </label>
          <label>
            Disclosure
            <textarea
              maxLength={1000}
              placeholder="Explain your relationship to PSST."
              value={input.disclosure}
              onChange={(e) => edit({ ...input, disclosure: e.target.value })}
            />
          </label>
          {checklist}
          {!!errors.length && (
            <div role="alert">
              {errors.map((error) => (
                <div key={error}>{error}</div>
              ))}
            </div>
          )}
          <div className="actions">
            <button className="primary" onClick={() => submit(false)}>
              {revision ? "Resubmit for review" : "Submit for review"}
              <ArrowRight />
            </button>
            <button className="secondary" onClick={() => submit(true)}>
              Save draft
            </button>
          </div>
          <small>Save before closing. Drafts stay in this browser.</small>
        </>
      ) : (
        <>
          {proof && stage !== "Draft" && (
            <>
              <h3>Revision {revision}</h3>
              <dl>
                {Object.entries(proof).map(
                  ([key, value]) =>
                    value && (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>{value}</dd>
                      </div>
                    ),
                )}
              </dl>
            </>
          )}
          {reviewing ? (
            <>
              {checklist}
              <label>
                Review note
                <textarea
                  value={note}
                  maxLength={1200}
                  onChange={(e) => write(e.target.value)}
                  placeholder="Describe what needs to change or why this draft works."
                />
              </label>
              <div className="actions">
                <button
                  className="primary"
                  disabled={!complete || containsSecret(note)}
                  onClick={() => record(entry("Accepted"))}
                >
                  Accept draft
                  <Check />
                </button>
                <button
                  className="secondary"
                  disabled={!note.trim() || containsSecret(note)}
                  onClick={() => record(entry("Changes"))}
                >
                  Request changes
                </button>
              </div>
              {containsSecret(note) && <div role="alert">Remove credentials from your note.</div>}
              <small>Changes require a note. Acceptance requires all checks.</small>
            </>
          ) : (
            <>
              <h3>Acceptance criteria</h3>
              <ol>
                {m.criteria.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ol>
            </>
          )}
        </>
      )}
      {proof && stage !== "Draft" && stage !== "Changes" && (
        <>
          <h3>Private handoff</h3>
          <p>
            Download the evidence to share privately. It includes the profile, draft and review
            history. Local roles do not verify identity.
          </p>
          <div className="actions">
            <File
              name={m.slug + "-evidence.json"}
              value={JSON.stringify(
                {
                  quest: m.title,
                  slug: m.slug,
                  channel: m.channel,
                  revision,
                  stage,
                  publication: "No publication performed",
                  reviewMode: "Local role simulation. Identities unverified.",
                  criteria: m.criteria,
                  proof,
                  history: history
                    .filter((e) => e.stage !== "Draft")
                    .map((e) => ({
                      at: e.at,
                      role: actor(e),
                      decision: actions[e.stage],
                      note: e.note,
                    })),
                },
                null,
                2,
              )}
            />
          </div>
        </>
      )}
      {!!history.length && (
        <details>
          <summary>Quest history</summary>
          {history.map((e, i) => (
            <p key={e.at + ":" + i}>
              {new Date(e.at).toLocaleString()} · {actions[e.stage]}
              <br />
              {e.note}
            </p>
          ))}
        </details>
      )}
    </>
  );
}

export function Community({ role, view }: { role: Role; view: View; openPanel?: never }) {
  const [{ data, raw, warning }, set] = useState(load);
  const { events, profiles } = data;
  const [panel, show] = useState<Mission | "My profiles" | "Clear data" | null>(null);
  const [search, find] = useState("");
  const [channel, pick] = useState("");
  const [area, choose] = useState("");
  const [filter, limit] = useState("");
  const selected = panel && typeof panel === "object" ? panel : null;
  const close = () => show(null);
  const reset = () => {
    find("");
    pick("");
    choose("");
    limit("");
  };
  function save(next: Data) {
    try {
      const serialized = next === initial ? null : JSON.stringify(next);
      if (raw !== localStorage.getItem(storage)) throw Error();
      if (serialized === null) localStorage.removeItem(storage);
      else {
        if (warning) throw Error();
        localStorage.setItem(storage, serialized);
      }
      set({ data: next, raw: serialized, warning: "" });
    } catch {
      if (next === initial) {
        set({
          data,
          raw,
          warning:
            "No data cleared. The saved copy changed or is unavailable. Reload before clearing it.",
        });
        return;
      }
      set({
        data: next,
        raw,
        warning:
          "Storage unavailable or changed in another tab. New changes stay in memory. Download submissions before leaving.",
      });
    }
  }
  const history = (m: Mission) => events.filter((e) => e.slug === m.slug);
  const status = (m: Mission) => history(m).at(-1)?.stage ?? "Open";
  const feed = events
    .slice()
    .reverse()
    .filter((e) => missions.some((m) => m.slug === e.slug));
  const matched = missions.filter((m) => {
    if (view === "mine") return status(m) !== "Open";
    if (view === "reviews") return status(m) === "In review";
    return (
      (!channel || m.channel === channel) &&
      (!area || m.area === area) &&
      [m.title, m.family, m.summary, m.area, m.channel]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    );
  });
  const visible = matched.filter((m) => view !== "board" || !filter || filter === status(m));
  const count = view === "activity" ? feed.length : visible.length;
  return (
    <section className="community">
      <div className="title">
        <h2>
          {headings[view]} <span aria-live="polite">{count}</span>
        </h2>
        <div className="actions">
          {role === "Builder" && (
            <button className="secondary" onClick={() => show("My profiles")}>
              <UserRound />
              My profiles
            </button>
          )}
          {(events.length > 0 || Object.values(profiles).some(Boolean) || warning) && (
            <button className="link" onClick={() => show("Clear data")}>
              Clear local data
            </button>
          )}
        </div>
      </div>
      {warning && <div role="alert">{warning}</div>}
      {view === "board" && (
        <>
          <div className="facets">
            <div>
              <Search />
              <input
                type="text"
                aria-label="Search community quests"
                placeholder="Search quests, skills or topics"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
            </div>
            <select
              aria-label="Contributor role"
              value={area}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All roles</option>
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <select aria-label="Channel" value={channel} onChange={(e) => pick(e.target.value)}>
              <option value="">All channels</option>
              {channels.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="filters" aria-label="Quest status" role="group">
            {["", ...stages].map((s) => (
              <button key={s} aria-pressed={filter === s} onClick={() => limit(s)}>
                {s || "All"}{" "}
                <span>{s ? matched.filter((m) => status(m) === s).length : matched.length}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <p className="local-note">
        This browser only. Roles are simulated. We never post, contact people or connect to your
        accounts.
      </p>
      {count === 0 ? (
        <div className="empty">
          <Search />
          <h3>
            {view === "board"
              ? "No matching quests"
              : view === "mine"
                ? "No drafts yet"
                : view === "activity"
                  ? "No activity yet"
                  : "No drafts awaiting review"}
          </h3>
          {view === "board" ? (
            <button className="link" onClick={reset}>
              Clear filters <ArrowRight />
            </button>
          ) : (
            <p>Open a community quest as a builder and submit a draft to start a review.</p>
          )}
        </div>
      ) : view === "activity" ? (
        <div className="feed">
          {feed.map((e, i) => {
            const m = missions.find((m) => m.slug === e.slug)!;
            return (
              <button key={e.at + ":" + i} onClick={() => show(m)}>
                <CircleCheck />
                <span>
                  <strong>
                    {actions[e.stage]} · {m.title}
                  </strong>
                  <small>
                    {actor(e)} · {e.note || m.channel}
                  </small>
                </span>
                <time dateTime={e.at}>{new Date(e.at).toLocaleString()}</time>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="cards">
          {visible.map((m) => (
            <button key={m.slug} className="card" onClick={() => show(m)}>
              <Status mission={m} stage={status(m)} />
              <div className="eyebrow">
                {m.channel} <span>/</span> {m.family}
              </div>
              <h3>{m.title}</h3>
              <p>{m.summary}</p>
              <div className="foot">
                <span>{m.area}</span>
                <i />
                <Clock />
                {m.time}
                <ArrowUpRight />
              </div>
            </button>
          ))}
        </div>
      )}
      {panel && (
        <Modal
          title={typeof panel === "string" ? panel : panel.channel + " / " + panel.family}
          close={close}
        >
          {warning && <div role="alert">{warning}</div>}
          {selected && (
            <Detail
              key={selected.slug + ":" + events.length}
              role={role}
              m={selected}
              profile={profiles[selected.channel] ?? ""}
              history={history(selected)}
              record={(entry) => save({ ...data, events: [...events, entry] })}
            />
          )}
          {panel === "My profiles" && (
            <Profiles
              profiles={profiles}
              save={(profiles) => {
                save({ ...data, profiles });
                close();
              }}
            />
          )}
          {panel === "Clear data" && (
            <>
              <h2>Clear community data?</h2>
              <p>
                This permanently removes community profiles, drafts and reviews from this browser.
                Your code quests stay unchanged.
              </p>
              <div className="actions">
                <button className="secondary" onClick={close}>
                  Cancel
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    save(initial);
                    reset();
                    close();
                  }}
                >
                  Clear community data
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
