import test from "node:test";
import assert from "node:assert/strict";
import fixture from "../fixtures/actions.json" with { type: "json" };
import { preview } from "../modules/actions.mts";

test("preserve order, exclusions, page marker and immutable inputs", () => {
  const page=structuredClone(fixture);
  assert.deepEqual(preview(page),{ids:fixture.data.slice(0,2).map(a=>a.id),more:true});
  assert.deepEqual(page,fixture);
});
test("an empty page and a page with no authorized agent actions are valid", () => {
  const sample=fixture.data[0];
  for(const data of [[],["new","done","declined","expired"].map((status,i)=>({...fixture.data[i],status})),
    [{...sample,executor:"psst"}]]) {
    assert.deepEqual(preview({object:"list",data,has_more:false}),{ids:[],more:false});
  }
});
test("reject malformed or ambiguous pages", () => {
  const row=fixture.data[0];
  for(const data of [[{...row,executor:"unknown"}],[{...row,id:""}],[row,row],[null]]) {
    assert.throws(()=>preview({...fixture,data}));
  }
  assert.throws(()=>preview({object:"error"}));
});

test("never sort by id or assume an unrecognized state is safe to show", () => {
  const [a,b,c]=fixture.data;
  assert.deepEqual(preview({...fixture,data:[b,c,a],has_more:false}),{ids:[b.id,a.id],more:false});
  for(const update of [{status:"unexpected"},{supersededBy:undefined},{executor:undefined},{id:null}]) {
    assert.throws(()=>preview({...fixture,data:[{...a,...update}]}));
  }
  assert.throws(()=>preview({...fixture,has_more:"false"}));
});

test("validate list and row envelopes and excluded rows before filtering", () => {
  const excluded=fixture.data[2];
  assert.throws(()=>preview({...fixture,object:"error"}));
  assert.throws(()=>preview({...fixture,data:[{...excluded,object:"unknown"}]}));
  assert.throws(()=>preview({...fixture,data:[excluded,excluded]}));
});
