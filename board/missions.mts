import { z } from "zod";

export type Mission = {
  slug: string;
  family: string;
  title: string;
  area: string;
  channel: "Medium" | "Reddit" | "DEV" | "YouTube" | "LinkedIn" | "Web";
  time: string;
  summary: string;
  steps: string[];
  criteria: string[];
  example: string;
};

export const missions: Mission[] = [
  {
    slug: "story",
    family: "Off-site content",
    area: "Writing",
    channel: "Medium",
    title: "Explain a 50% visibility score",
    time: "30–45 min",
    summary: "Draft a Medium story about how one missing answer changes the story behind a number.",
    steps: [
      "Cite the definition of visibility. Sketch two answers and one unanswered prompt.",
      "Write a headline and two short paragraphs. Show the count, then discuss the small sample.",
    ],
    criteria: [
      "One mention in two answers gives 50%. The unanswered prompt stays separate.",
      "Label the example as synthetic and disclose your role before the first claim.",
    ],
    example:
      "What did we count? In this demo, one of two answers named our brand. A third prompt returned nothing.",
  },
  {
    slug: "reply",
    family: "Community",
    area: "Community",
    channel: "Reddit",
    title: "Answer a Reddit question",
    time: "15–20 min",
    summary: "Help a reader understand how a site can earn a citation without a brand mention.",
    steps: [
      "Read the community rules. Cite the rule that matters for a contributor answering this question.",
      "Draft a standalone reply with your affiliation and a fictional example. Explain when to skip the reply.",
    ],
    criteria: [
      "Answer directly without pitching PSST, dropping links or asking for votes.",
      "Keep the reply offline. If the rules bar participation, record that decision.",
    ],
    example:
      "I contribute to PSST Builders. Imagine a guide links to the source of a chart but never names its publisher.",
  },
  {
    slug: "guide",
    family: "Content",
    area: "Writing",
    channel: "DEV",
    title: "Write a diagnostic walkthrough",
    time: "25–35 min",
    summary:
      "Draft a DEV guide for someone whose installation check passes with zero published pages.",
    steps: [
      "Cite the diagnostic reference. Use a fictional site with a verified domain and an empty page list.",
      "Write the expected result, what it proves and the next read-only check.",
    ],
    criteria: [
      "Separate domain verification from publication and include both results.",
      "Use sample output only. Leave out keys, private logs and live commands.",
    ],
    example:
      "The domain check passed. The demo has zero published pages. Look for an entry in the page export next.",
  },
  {
    slug: "film",
    family: "Creative move",
    area: "Design",
    channel: "YouTube",
    title: "Storyboard a 30-second demo",
    time: "20–30 min",
    summary: "Plan a captioned YouTube short showing the difference between zero and missing data.",
    steps: [
      "Find a definition of the metric. Sketch a title frame, a measured result and an empty result.",
      "Give each shot a duration, a visual cue and a caption that works with sound off.",
    ],
    criteria: [
      "Three shots total 30 seconds. Captions carry the distinction without relying on color.",
      "The measured case shows a count. The empty case makes no percentage claim.",
    ],
    example:
      "10–20 s · Zoom in on two sample answers. Caption — Neither names the brand. Zero of two gives 0%.",
  },
  {
    slug: "angle",
    family: "Earned mentions",
    area: "Community",
    channel: "LinkedIn",
    title: "Find an editorial angle",
    time: "20–30 min",
    summary: "Prepare a LinkedIn research note an independent editor could investigate.",
    steps: [
      "Cite one public article on AI search. Identify a question it leaves open for its audience.",
      "Propose a small comparison with fictional data and a result that would challenge the idea.",
    ],
    criteria: [
      "Name the audience, the unanswered question and a check another writer can repeat.",
      "Disclose the relationship. Keep editorial decisions independent and send no pitches.",
    ],
    example:
      "For newsletter editors, how often does a citation name the publisher? Compare the wording of three sample answers.",
  },
  {
    slug: "faq",
    family: "Owned content",
    area: "Writing",
    channel: "Web",
    title: "Write a first-run FAQ",
    time: "15–20 min",
    summary: "Draft two short answers for a PSST help page about unavailable measurements.",
    steps: [
      "Use a public guide to identify one missing input and one empty result.",
      "Write a question for each case. Give each reader a safe next check.",
    ],
    criteria: [
      "Both answers cite the relevant section and preserve the stated reason.",
      "Each answer fits in two sentences and avoids speculation about recovery time.",
    ],
    example:
      "Why is my chart empty? In this demo no prompts returned an answer. Check the answered count for your date range.",
  },
  {
    slug: "listing",
    family: "Third-party listings",
    area: "Research",
    channel: "Web",
    title: "Check a directory entry",
    time: "15–25 min",
    summary: "Map a fictional PSST listing to the fields a public software directory requests.",
    steps: [
      "Cite a directory’s listing instructions and choose three required fields.",
      "Draft field values from a public product description. Mark any unsupported value unknown.",
    ],
    criteria: [
      "Show the three field labels, values and supporting passages.",
      "Leave unsupported awards, pricing and ratings blank. Submit nothing to the directory.",
    ],
    example:
      "Demo directory · Category — analytics. Description — counts mentions in answers. Pricing — unknown.",
  },
  {
    slug: "gap",
    family: "Product gap",
    area: "UX & QA",
    channel: "Web",
    title: "Reproduce a confusing empty state",
    time: "20–30 min",
    summary:
      "Turn one possible misunderstanding in a sample report into a testable product request.",
    steps: [
      "Cite the expected behavior. Sketch what a reader sees when a report has no answers.",
      "Describe the problem, propose one label and test it against a measured zero.",
    ],
    criteria: [
      "A reviewer can reconstruct both states from your sample inputs.",
      "Identify the proposal as a hypothesis unless you observed the issue.",
    ],
    example:
      "Mock report · A blank tile could mean loading. Show “No answers yet” for an empty sample and “0 of 4” for a measured zero.",
  },
  {
    slug: "facts",
    family: "Product facts",
    area: "Research",
    channel: "Web",
    title: "Check a product claim",
    time: "15–20 min",
    summary: "Give reviewers a sentence about PSST they can trace back to a primary source.",
    steps: [
      "Choose one public PSST description. Record its heading and the date you read it.",
      "Paraphrase one supported fact and flag a stronger inference the source leaves open.",
    ],
    criteria: [
      "The reviewer can locate the supporting phrase on the cited page.",
      "The claim keeps its scope and avoids promises about future visibility.",
    ],
    example:
      "The sample report counts mentions. A rise in that count alone cannot explain what caused the change.",
  },
  {
    slug: "schema",
    family: "Structured data",
    area: "Research",
    channel: "Web",
    title: "Map a guide to metadata",
    time: "20–30 min",
    summary: "Create a plain-language field map for a fictional PSST guide. No markup needed.",
    steps: [
      "Cite a vocabulary reference for an article. Pick three fields visible on a sample guide.",
      "Pair each field with its visible value and identify one missing detail.",
    ],
    criteria: [
      "Each proposed value has a visible counterpart and a field name from the reference.",
      "Missing details remain unknown. Omit invented authors, dates and endorsements.",
    ],
    example:
      "Demo guide · The page heading supplies the headline. No byline is visible, so leave the author open.",
  },
  {
    slug: "paths",
    family: "Internal linking",
    area: "UX & QA",
    channel: "Web",
    title: "Connect two help pages",
    time: "10–15 min",
    summary: "Give a reader a clear route from a visibility chart to its calculation.",
    steps: [
      "Cite the destination section and name the question it answers.",
      "Draft one linking sentence and show its position in a sample report.",
    ],
    criteria: [
      "Record the source heading, destination heading and exact link text.",
      "Read the link aloud in isolation. Its destination should still be clear.",
    ],
    example: "Below the demo chart, add “How PSST counts answered prompts” beside the sample size.",
  },
  {
    slug: "indexing",
    family: "Technical SEO",
    area: "UX & QA",
    channel: "Web",
    title: "Spot a missing sitemap entry",
    time: "15–25 min",
    summary: "Compare two short lists of fictional page paths and explain what needs checking.",
    steps: [
      "Cite a sitemap reference. List two published demo paths and a sitemap that omits one.",
      "Show the difference and propose the first check for the missing path.",
    ],
    criteria: [
      "Include one matching path and one omission so a reviewer can repeat the comparison.",
      "Keep sitemap inclusion separate from indexing. No crawling or changes to live sites.",
    ],
    example:
      "Both lists contain /guide. Only the demo export contains /faq. Check whether /faq belongs in this sitemap.",
  },
  {
    slug: "local",
    family: "Local presence",
    area: "Local",
    channel: "Web",
    title: "Audit a local event card",
    time: "15–20 min",
    summary: "Make a fictional PSST workshop easy to find for someone in your city.",
    steps: [
      "Cite a public local event guide. Pick a city and create a fictional workshop time and venue.",
      "Compare a mock calendar entry with the event card. Flag one discrepancy.",
    ],
    criteria: [
      "Show the city, local time, time zone and a corrected line in the local language.",
      "Label all event details fictional and leave real maps and listings untouched.",
    ],
    example:
      "Atelier fictif à Lyon · La fiche indique 14 h et le calendrier 15 h. Confirmer l’heure de Paris avant diffusion.",
  },
  {
    slug: "correction",
    family: "External corrections",
    area: "Research",
    channel: "Web",
    title: "Draft a factual correction",
    time: "15–25 min",
    summary: "Correct a fictional third-party description of a PSST result with one precise edit.",
    steps: [
      "Find a primary definition. Create a sample sentence that mixes up citations and recommendations.",
      "Show the original line, replacement and a brief explanation for an editor.",
    ],
    criteria: [
      "The revised wording follows the cited definition and preserves the original scope.",
      "Identify the passage as fictional. Leave out contact information and send nothing.",
    ],
    example:
      "Demo copy says “recommended twice.” Two linked sources support “cited twice.” The sample gives no preference.",
  },
  {
    slug: "clarity",
    family: "AI readability",
    area: "Writing",
    channel: "Web",
    title: "Make a paragraph stand alone",
    time: "10–20 min",
    summary: "Rewrite a vague report excerpt so a reader can understand it outside the chart.",
    steps: [
      "Cite a metric definition. Write a short fictional excerpt with a vague pronoun.",
      "Name the subject, time window and sample size. Ask one question the rewrite answers.",
    ],
    criteria: [
      "Show both versions and the answer a reader can extract from the new one.",
      "Keep the same numbers and avoid predictions about how AI systems will respond.",
    ],
    example:
      "Replace “It reached half” with “In Monday’s sample, two of four answers mentioned the demo brand.”",
  },
  {
    slug: "evidence",
    family: "Customer evidence",
    area: "Research",
    channel: "Web",
    title: "Design a proof checklist",
    time: "20–25 min",
    summary: "Decide what evidence a reviewer would need before accepting an outcome claim.",
    steps: [
      "Cite the measurement definition. Make a blank template for a baseline and a follow-up.",
      "Test the template on fictional counts with one missing field. Explain what to withhold.",
    ],
    criteria: [
      "Ask for dates, sample sizes, comparable conditions and permission to use evidence.",
      "Use no customer records, names or testimonials. Hold any claim that lacks support.",
    ],
    example:
      "Demo only · Week one has 2 mentions in 8 answers. Week two has 3 mentions with no total. Hold the comparison.",
  },
  {
    slug: "layout",
    family: "Page formatting",
    area: "Design",
    channel: "Web",
    title: "Fit a report on a phone",
    time: "15–25 min",
    summary: "Sketch a narrow screen that keeps a visibility score and its caveat together.",
    steps: [
      "Cite a readability guideline. Sketch the reading order at a width of 390 pixels using text.",
      "Try a long label and an unavailable value. Describe where each wraps.",
    ],
    criteria: [
      "Include the label, value, sample and caveat in reading order.",
      "Both states remain understandable in plain text with no color cues.",
    ],
    example:
      "First line — Demo visibility. Second line — 1 of 2 answers (50%). Third line — Small sample.",
  },
  {
    slug: "page",
    family: "Owned pages",
    area: "Design",
    channel: "Web",
    title: "Plan a starter page",
    time: "20–30 min",
    summary: "Draw a text outline for a newcomer choosing their first PSST Builders quest.",
    steps: [
      "Cite the contribution guide and choose a first-time contributor’s goal.",
      "Order three sections. Give each a heading, a reader question and a next step.",
    ],
    criteria: [
      "A reader can find a suitable task, its evidence requirements and its review path.",
      "State what stays local and where a maintainer makes a decision.",
    ],
    example:
      "Section two · What should I hand in? Show an annotated sample and the two checks a reviewer will apply.",
  },
  {
    slug: "locale",
    family: "Internationalization",
    area: "Local",
    channel: "Web",
    title: "Translate a result card",
    time: "15–20 min",
    summary: "Adapt a measured result and an unavailable state for readers in a second language.",
    steps: [
      "Choose a locale and cite a local style guide. Start with one mention in four answers.",
      "Write both labels in English and the target language. Explain one formatting choice.",
    ],
    criteria: [
      "Preserve counts, percentage and the reason data is unavailable.",
      "Include the locale and show how a reviewer can check the meaning in English.",
    ],
    example:
      "French (France) · 1 réponse sur 4 (25 %). For an empty sample, use “Indisponible — aucune réponse”.",
  },
  {
    slug: "handoff",
    family: "AI agent readiness",
    area: "UX & QA",
    channel: "Web",
    title: "Write a read-only task brief",
    time: "20–25 min",
    summary: "Help an assistant decide which sample task to display and when to stop.",
    steps: [
      "Cite a task reference. Sketch one planned agent task and one already completed task.",
      "Write instructions for choosing the next ID and a stop rule for missing information.",
    ],
    criteria: [
      "Show expected output for both tasks and one incomplete record.",
      "Keep the exercise on paper. No assignment, publishing, tool calls or state changes.",
    ],
    example:
      "Demo A is planned for an agent. Demo B is done. Display A only. If the owner field is missing, stop for review.",
  },
  {
    slug: "links",
    family: "Link exchange",
    area: "Community",
    channel: "Web",
    title: "Review a proposed resource link",
    time: "10–15 min",
    summary: "Evaluate a resource on its usefulness and flag requests for a return link.",
    steps: [
      "Cite a public editorial policy. Describe the reader question a resource could answer.",
      "Compare an independent citation with a fictional offer that requires a backlink.",
    ],
    criteria: [
      "Explain the editorial value of the source and disclose any relationship.",
      "Reject conditional links. Do not trade links, contact publishers or arrange placements.",
    ],
    example:
      "A glossary could explain the demo metric. Decline the offer that makes access conditional on a return link.",
  },
];

const profiles: Record<Exclude<Mission["channel"], "Web">, RegExp> = {
  Medium: /^medium\.com\/@[\w-][\w.-]*\/?$/,
  Reddit: /^reddit\.com\/(?:user|u)\/[\w-]+\/?$/,
  DEV: /^dev\.to\/(?!(?:settings|dashboard|enter|new|search|tags|about|contact|admin|privacy|terms)\/?$)[\w-]+\/?$/i,
  YouTube: /^youtube\.com\/(?:@[\w-][\w.-]*|channel\/UC[\w-]{22})\/?$/,
  LinkedIn: /^linkedin\.com\/in\/[\w-]+\/?$/,
};

// Local warning for common credentials. Reviewers still check every draft before sharing.
export function containsSecret(text: string): boolean {
  return (
    /(?:\b|_)(?:api[-_ ]?key|(?:access|refresh|auth)[-_ ]?token|token|password|secret|signature|key|authorization)["']?\s*[:=]\s*\S/i.test(
      text,
    ) ||
    /\b(?:gh[pousr]_|github_pat_|psst_(?:live|test|key|sk|api)_|sk[-_]|xox[baprs]-)[\w-]{8,}/i.test(
      text,
    ) ||
    /\bbearer\s+\S+|-----BEGIN [\w ]*PRIVATE KEY-----|https?:\/\/[^/\s]+:[^/\s]+@/i.test(text)
  );
}

function publicUrl(value: string): URL | undefined {
  try {
    const url = new URL(value);
    const host = value.match(/^https:\/\/([^/?#]+)/i)?.[1]?.toLowerCase();
    if (
      host !== url.hostname ||
      !z.regexes.domain.test(host) ||
      /\.(?:local|internal|localhost)$/.test(host)
    )
      return;
    const decoded = decodeURIComponent(value);
    if (/\s/.test(value) || /[\\\p{Cc}\p{Cf}]/u.test(decoded) || containsSecret(decoded)) return;
    return url;
  } catch {
    return;
  }
}

export function validProfile(channel: string, profile: string): boolean {
  const value = profile.trim();
  if (!value) return channel === "Web";
  const url = publicUrl(value);
  if (!url || /[?#]/.test(value)) return false;
  if (channel === "Web") return true;
  const path = value.slice("https://".length + url.hostname.length);
  return (
    Object.hasOwn(profiles, channel) &&
    profiles[channel as keyof typeof profiles].test(url.hostname.replace(/^www\./, "") + path)
  );
}

const normalize = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

type Evidence = { source: string; draft: string; disclosure: string; profile: string };

export function unchanged(previous: Evidence, next: Evidence) {
  return (Object.keys(previous) as (keyof Evidence)[]).every(
    (field) => previous[field].trim() === next[field].trim(),
  );
}

export function validateEvidence(
  m: Mission,
  input: Evidence,
  saveDraft = false,
): string[] {
  const errors: string[] = [];
  if ((!saveDraft || input.profile.trim()) && !validProfile(m.channel, input.profile))
    errors.push(
      "Use a direct HTTPS link to your public " +
        m.channel +
        " profile without tracking parameters.",
    );
  const source = input.source.trim();
  if ((!saveDraft || source) && !publicUrl(source))
    errors.push("Cite the public HTTPS page that supports your work.");
  if (Object.values(input).some(containsSecret))
    errors.push("Remove credentials and private links.");
  const draft = normalize(input.draft);
  if (saveDraft) {
    if (!draft && !source) errors.push("Enter a draft or source before saving.");
    return errors;
  }
  if (
    draft.length < 40 ||
    /^https?:\/\/\S+$/.test(draft) ||
    missions.some((q) => draft.includes(normalize(q.example)))
  )
    errors.push("Write your own draft of at least 40 characters. Leave the sample out.");
  const disclosure = normalize(input.disclosure);
  if (disclosure.length < 10 || disclosure === draft || !/\bpsst\b/.test(disclosure))
    errors.push(
      "Explain your relationship to PSST and any compensation in at least 10 characters.",
    );
  return errors;
}
