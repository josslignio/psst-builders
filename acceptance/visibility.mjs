import test from "node:test";
import assert from "node:assert/strict";
import v from "../fixtures/visibility.json" with { type: "json" };
import { display } from "../modules/visibility.mts";

test("use the supplied ratio, carry counts and flag limited evidence", () => {
  assert.equal(display(v),"50.0% (1/2)");
  assert.equal(display({...v,value:0,numerator:0}),"0.0% (0/2)");
  assert.equal(display({...v,status:"limited",value:1/3,denominator:3}),"33.3% (1/3) · limited");
});
test("missing data is never zero", () => {
  for(const status of ["not_connected","not_available"]) {
    assert.equal(display({...v,value:null,numerator:0,denominator:0,status,reason:"No data"}),"Unavailable · No data");
  }
});
test("malformed values fail instead of producing a percentage", () => {
  for (const item of [null,{...v,kind:"count"},{...v,denominator:0},{...v,numerator:3},
    {...v,value:2},{...v,value:null},{...v,status:"unknown"},{...v,value:NaN}]) {
    assert.throws(()=>display(item));
  }
});

test("respect server precision, supply fallback copy and reject unsafe counts", () => {
  assert.equal(display({...v,numerator:2,denominator:3,value:0.666}),"66.6% (2/3)");
  assert.equal(display({...v,status:"not_available",value:null,numerator:0,denominator:0}),"Unavailable");
  for(const numerator of [-1,1.5,Number.MAX_SAFE_INTEGER+1]) assert.throws(()=>display({...v,numerator}));
  assert.throws(()=>display({...v,denominator:Number.MAX_SAFE_INTEGER+1}));
});

test("reject negative ratios and measured values paired with an unavailable status", () => {
  for(const patch of [{value:-0.1},{value:0,status:"not_available"},{value:1,status:"not_connected"}]) {
    assert.throws(()=>display({...v,...patch}));
  }
});
