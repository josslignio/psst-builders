import test from "node:test";
import assert from "node:assert/strict";
import example from "../fixtures/doctor.json" with { type: "json" };
import { summarize } from "../modules/doctor.mts";

test("P41 is compatible with a passing installation and zero published pages", () => {
  assert.equal(summarize(example), "checks-passed-no-pages");
  assert.equal(summarize({...example, checks: example.checks.slice(0, 1)}), "checks-passed");
});
test("a missing, unknown or contradictory result cannot earn a pass", () => {
  for (const value of [null, {}, {...example, checks: []}, {...example, command: "status"},
    {...example, contract: "2.0"}, {...example, checks: [{check:"verify",status:"failed"}]},
    {...example, checks: [null]}, {...example, checks: [example.checks[1]]}]) {
    assert.equal(summarize(value), "invalid");
  }
});
test("failure, pending and connectivity take precedence over the empty-site message", () => {
  for (const [exit, state] of [[1,"failed"],[3,"waiting"],[4,"unreachable"]]) {
    const status = exit === 3 ? "waiting" : "failed";
    assert.equal(summarize({...example,exit,checks:[{check:"verify",status},example.checks[1]]}),state);
  }
});
test("a guides-section notice does not describe the whole site", () => {
  const notice = {...example.checks[1],check:"section:guide"};
  assert.equal(summarize({...example,checks:[example.checks[0],notice]}),"checks-passed");
});

test("unsupported and malformed result types do not produce a green check", () => {
  for(const patch of [{exit:12},{exit:"0"},{contract:"1.foo"},{checks:[...example.checks,{check:"foo",status:"unknown"}]}]) {
    assert.equal(summarize({...example,...patch}),"invalid");
  }
});
