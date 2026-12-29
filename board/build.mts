import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { slugs, type Quest, type Data, type Snapshot } from "./domain.mts";
import { classify, metadata } from "./github.mts";
import { contractPaths, fingerprint, marker, ownerLogin, validateRepo } from "./contract.mts";

const read = (path: string) => readFileSync(path, "utf8");
const quests: Quest[] = slugs.map((slug) => {
  const paths = contractPaths(slug);
  const inputs = paths.map(read);
  const brief = inputs[0]!;
  const fixture = inputs[1]!;
  const id = brief.match(/^# (Q\d+) /)?.[1];
  const summary = brief.split(" — ")[1]?.split("\n")[0];
  const criteria = brief
    .split("\n- ")
    .slice(1)
    .map((s) => s.trim());
  if (!id || !summary || !criteria.length) throw Error("Incomplete contract " + slug);
  JSON.parse(fixture);
  const digest = fingerprint(inputs);
  return { slug, id, brief, summary, criteria, fixture, digest, tag: marker({ slug, digest }) };
});

function github(repo: string): Snapshot {
  const owner = ownerLogin();
  validateRepo(repo, owner);
  function get(path: string, paginate = false): unknown {
    const api = "repos/" + repo + (path ? "/" + path : "");
    const args = [
      "api",
      "--hostname",
      "github.com",
      api,
      ...(paginate ? ["--paginate", "--slurp"] : []),
    ];
    const parsed: unknown = JSON.parse(
      execFileSync("gh", args, { encoding: "utf8", timeout: 30000, maxBuffer: 32 * 1024 * 1024 }),
    );
    if (!paginate) return parsed;
    if (!Array.isArray(parsed)) throw Error("Invalid page.");
    return parsed.flatMap((page: unknown) => {
      const rows =
        path.startsWith("actions/") && page && typeof page === "object" && "workflow_runs" in page
          ? page.workflow_runs
          : page;
      if (!Array.isArray(rows)) throw Error("Missing page.");
      return rows;
    });
  }
  if (metadata.parse(get("")).full_name.toLowerCase() !== repo.toLowerCase())
    throw Error("Unexpected repository.");
  const issues = get("issues?state=all&per_page=100", true);
  const pulls = get("pulls?state=all&base=main&per_page=100", true);
  const rows = Object.fromEntries(
    quests.map((q) => [
      q.slug,
      classify(q, owner, issues, pulls, (path) =>
        get(
          path,
          path.startsWith("pulls/") || path.startsWith("actions/") || path.endsWith("/comments"),
        ),
      ),
    ]),
  ) as Snapshot["rows"];
  return { repo, captured: new Date().toISOString(), rows };
}
const args = process.argv.slice(2);
if (args.length && (args[0] !== "--github" || args.length !== 2))
  throw Error("Use npm run board:github -- OWNER/psst-builders");
const snapshot = args[1] ? github(args[1]) : undefined;
const data: Data = {
  quests,
  snapshot,
  example: read("modules/doctor.mts"),
  tests: read("acceptance/doctor.mjs"),
  guide: read("CONTRIBUTING.md"),
  prTemplate: read(".github/pull_request_template.md"),
};
const result = await build({
  entryPoints: [!snapshot && existsSync("board/Studio.tsx") ? "board/Studio.tsx" : "board/web.tsx"],
  bundle: true,
  write: false,
  format: "iife",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "inline",
});
const script = result.outputFiles[0]!.text.replaceAll(/<\/script/gi, "<\\/script");
const font = readFileSync(
  "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
).toString("base64");
const notices = [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "zod",
  "@fontsource-variable/geist",
]
  .map((n) => n + "\n" + read("node_modules/" + n + "/LICENSE"))
  .join("\n\n");
const css = read("board/style.css") + "\n" + read("board/community.css");
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; font-src data:; img-src data:; base-uri \'none\'; form-action \'none\'"><title>PSST Builders · Quest board</title><style>@font-face{font-family:Geist;src:url(data:font/woff2;base64,' +
  font +
  ') format("woff2");font-weight:100 900;font-display:swap}' +
  css +
  '</style></head><body><div id="root"></div><script type="application/json" id="payload">' +
  JSON.stringify(data).replaceAll("<", "\\u003c") +
  "</script><script>" +
  script +
  "</script><!-- " +
  notices.replaceAll("--", "–") +
  " --></body></html>";
mkdirSync("dist", { recursive: true });
const out = snapshot ? "dist/github.html" : "dist/index.html";
writeFileSync(out, html);
console.log(
  out + " · " + quests.length + " contracts · " + (snapshot ? snapshot.repo : "offline sandbox"),
);
