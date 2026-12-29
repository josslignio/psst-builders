import test from "node:test";
import assert from "node:assert/strict";
import fixture from "../fixtures/status.json" with { type: "json" };
import { compare } from "../modules/status.mts";

test("same path and version leave the manifest unchanged", () => {
  assert.deepEqual(compare(fixture,structuredClone(fixture)),{added:[],changed:[],removed:[]});
});
test("report manifest changes by path without claiming a live deployment", () => {
  const page = fixture.pages[0];
  const before = {...fixture,pages:[page,{...page,path:"/resources/gone"}]};
  const after = {...fixture,pages:[{...page,path:"/resources/new"},{...page,version:"123456789abc"}]};
  assert.deepEqual(compare(before,after),{added:["/resources/new"],changed:[page.path],removed:["/resources/gone"]});
});
test("misleading or ambiguous comparisons fail closed", () => {
  for (const change of [{site:null},{site:"site_bbbbbbbbbbbbbbbb"},{contract:"2.0"},
    {command:"doctor"},{exit:1},{pages:[...fixture.pages,...fixture.pages]},
    {pages:[{...fixture.pages[0],version:""}]}]) {
    const bad={...fixture,...change};
    assert.throws(()=>compare(fixture,bad));
    assert.throws(()=>compare(bad,fixture));
  }
});

test("ignore incidental metadata, sort all three groups and preserve both inputs", () => {
  const record=(path,version="123456789abc")=>({...fixture.pages[0],path:"/resources/"+path,version});
  const prior={...fixture,pages:["z","a","d","b","old"].map(k=>record(k))};
  const next={...fixture,pages:[record("d","bbbbbbbbbbbb"),record("b","cccccccccccc"),
    record("x"),record("j"),{...record("old"),title:"Changed",updatedAt:"2026-11-01T12:00:00Z"}]};
  const snapshot=structuredClone([prior,next]);
  assert.deepEqual(compare(prior,next),{
    added:["/resources/j","/resources/x"],changed:["/resources/b","/resources/d"],removed:["/resources/a","/resources/z"]
  });
  assert.deepEqual([prior,next],snapshot);
  for (const bad of [{...prior,site:""},{...prior,pages:[{...record("a"),path:""}]}]) {
    assert.throws(()=>compare(bad,bad));
  }
});

test("accept compatible minor contracts and reject malformed identifiers", () => {
  assert.deepEqual(compare(fixture,{...fixture,contract:"1.3"}),{added:[],changed:[],removed:[]});
  assert.throws(()=>compare(fixture,{...fixture,contract:"1.foo"}));
});
