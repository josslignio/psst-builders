import { test } from "node:test";
import assert from "node:assert/strict";
import { slugs } from "./domain.mts";
import { missions, validProfile, validateEvidence, unchanged } from "./missions.mts";

const profiles = {
  Medium: "https://medium.com/@demo_writer",
  Reddit: "https://www.reddit.com/user/demo_writer/",
  DEV: "https://dev.to/demo_writer",
  YouTube: "https://www.youtube.com/@demo_writer",
  LinkedIn: "https://www.linkedin.com/in/demo-writer/",
  Web: "",
};
const evidence = {
  source: "https://example.org/resources/demo",
  draft: "A name in one answer and a citation in another are two separate observations.",
  disclosure: "I volunteer with PSST Builders.",
  profile: "",
};
const web = missions.find((m) => m.channel === "Web");

test("All 21 families have a distinct brief, review criteria and synthetic example", () => {
  const families = [
    "Earned mentions",
    "Owned content",
    "Third-party listings",
    "Product gap",
    "Off-site content",
    "Content",
    "Community",
    "Creative move",
    "Product facts",
    "Structured data",
    "Internal linking",
    "Technical SEO",
    "Local presence",
    "External corrections",
    "AI readability",
    "Customer evidence",
    "Page formatting",
    "Owned pages",
    "Internationalization",
    "AI agent readiness",
    "Link exchange",
  ];
  assert.deepEqual(missions.map((m) => m.family).sort(), families.sort());
  for (const key of ["slug", "title", "summary", "example"]) {
    assert.equal(new Set(missions.map((m) => m[key])).size, families.length);
  }
  assert.ok(new Set(missions.map((m) => m.area)).size <= 6);
  assert.deepEqual(new Set(missions.map((m) => m.channel)), new Set(Object.keys(profiles)));
  for (const m of missions) {
    assert.match(m.slug, /^[a-z]+$/);
    assert.ok(![...slugs, "doctor"].includes(m.slug));
    assert.ok(m.steps.length >= 2 && m.criteria.length >= 2);
    for (const value of Object.values(m).flat()) assert.ok(value.trim());
  }
});

test("Every channel accepts a declared profile and rejects another channel's profile", () => {
  for (const m of missions) {
    const profile = profiles[m.channel];
    assert.deepEqual(validateEvidence(m, { ...evidence, profile }), [], m.channel);
    if (m.channel === "Web") continue;
    for (const other of Object.values(profiles).filter((p) => p !== profile)) {
      assert.ok(validateEvidence(m, { ...evidence, profile: other }).length, m.channel);
    }
  }
  assert.ok(validProfile("Web", "https://example.org/author"));
  assert.ok(validProfile("Reddit", "https://reddit.com/u/demo_writer"));
  assert.ok(validProfile("YouTube", "https://youtube.com/channel/UC1234567890123456789012"));
  assert.ok(!validProfile("Unknown", profiles.Medium));
});

test("Profile checks reject pages, redirects, lookalikes and hidden credentials", () => {
  for (const [channel, profile] of [
    ["Medium", "https://medium.com/"],
    ["Medium", "https://medium.com/@writer/article"],
    ["Medium", "https://medium.com.evil.example/@writer"],
    ["Medium", "https://example.org@medium.com/@writer"],
    ["Medium", "https://medium.com/@writer?redirect=elsewhere"],
    ["Medium", "https://medium.com/other/../@writer"],
    ["Reddit", "https://reddit.com/r/demo"],
    ["Reddit", "https://reddit.com/user/demo/comments/123"],
    ["DEV", "https://dev.to/settings"],
    ["DEV", "https://dev.to/author/post"],
    ["YouTube", "https://youtube.com/watch?v=abc"],
    ["LinkedIn", "https://www.linkedin.com/feed/"],
    ["Web", "https://example.org/?token=private"],
  ])
    assert.equal(validProfile(channel, profile), false, profile);
});

test("Sources need one unambiguous HTTPS URL", () => {
  for (const source of [
    "",
    "bad link",
    "javascript:alert(1)",
    "http://example.org",
    "https:/example.org",
    "https://localhost",
    "https://127.0.0.1",
    "https://internal.local",
    "https://a..org",
    "https://example.org@evil.example",
    "https://user:pass@example.org",
    "https://exam\nple.org",
    "https://example.org\\@other.example",
    "https://example.org/%xx",
    "https://example.org/a b",
  ])
    assert.ok(validateEvidence(web, { ...evidence, source }).length, source);
  assert.deepEqual(
    validateEvidence(web, { ...evidence, source: "https://example.org/été#intro" }),
    [],
  );
});

test("Reject empty, short or copied submissions and missing affiliation", () => {
  for (const changes of [
    { draft: "   " },
    { draft: "Done" },
    { draft: evidence.source },
    { draft: "  " + web.example.toUpperCase().replaceAll(" ", "\n") },
    { draft: missions[0].example },
    { disclosure: "" },
    { disclosure: "PSST" },
    { disclosure: "I wrote this today." },
    { draft: "https://example.org/a-single-very-long-source-url" },
  ])
    assert.ok(validateEvidence(web, { ...evidence, ...changes }).length);
});

test("Flag common secrets in all fields without echoing them", () => {
  for (const [field, value] of [
    ["source", "https://example.org/?access%5Ftoken=private"],
    ["profile", "https://example.org/?key=private"],
    ["draft", evidence.draft + " ghp_1234567890abcdefghij"],
    ["draft", evidence.draft + " psst_live_abcdefghijk"],
    ["draft", evidence.draft + " -----BEGIN PRIVATE KEY-----"],
    ["draft", evidence.draft + " password=private"],
    ["draft", evidence.draft + " PSST_API_KEY=private"],
    ["draft", evidence.draft + " Authorization: Basic private"],
    ["disclosure", evidence.disclosure + " Bearer abcdefghijkl"],
  ]) {
    const errors = validateEvidence(web, { ...evidence, [field]: value });
    assert.ok(errors.length, field);
    assert.ok(errors.every((message) => !message.includes(value)));
  }
});

test("A partial draft can wait for the profile and disclosure, but still needs safe fields", () => {
  const medium = missions.find((m) => m.channel === "Medium");
  const partial = { draft: "My first line", disclosure: "", source: "", profile: "" };
  assert.deepEqual(validateEvidence(medium, partial, true), []);
  assert.ok(validateEvidence(medium, partial).length);
  assert.deepEqual(
    validateEvidence(medium, { ...partial, source: "https://example.org/#intro" }, true),
    [],
  );
  for (const fields of [
    { draft: "" },
    { profile: profiles.Reddit },
    { draft: '{"password":"example"}' },
    { source: "https://example.org/%0a" },
    { source: "https://example.org/?access%5Ftoken=private" },
  ])
    assert.ok(validateEvidence(medium, { ...partial, ...fields }, true).length);
});

test("Public profile host matching is case insensitive",()=>assert.ok(validProfile("Medium","https://Medium.com/@testuser")));

test("Revision comparison ignores padding and checks every previous submission", () => {
  const revised = { ...evidence, draft: evidence.draft + " Explain the sample." };
  const history = [evidence, revised];
  assert.ok(history.some((p) => unchanged(p, { ...evidence, draft: " " + evidence.draft })));
  assert.ok(!history.some((p) => unchanged(p, { ...revised, draft: revised.draft + " Context." })));
});
