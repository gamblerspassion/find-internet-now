import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { assertShard, padZip, isZip } from "../src/data/schemas/guards.ts";

const fixture = (schema, zip="10001") => ({schema, prefix:"100", markets:{[zip]:{zip}}});

test("actual national v1.2 shard is accepted", () => {
  const real = JSON.parse(readFileSync(resolve("public/data/markets/100.json"), "utf8"));
  assert.ok(Object.keys(assertShard(real,"100").markets).length > 0);
});
test("legacy fixture schema still works", () => {
  assert.equal(assertShard(fixture("market-shard"),"100").schema,"market-shard");
});
test("unrecognized format rejected", () => {
  assert.throws(() => assertShard(fixture("signal.market-shard.v99"),"100"),/Unexpected shard schema/);
});
test("missing format rejected", () => {
  assert.throws(() => assertShard(fixture(undefined),"100"),/Unexpected shard schema/);
});
test("wrong prefix and mismatched record rejected", () => {
  assert.throws(() => assertShard({...fixture("signal.market-shard.v1.2"),prefix:"001"},"100"),/prefix mismatch/);
  assert.throws(() => assertShard(fixture("signal.market-shard.v1.2","10500"),"100"),/Malformed or misplaced/);
  assert.throws(() => assertShard({schema:"signal.market-shard.v1.2",prefix:"100",markets:{"10001":{zip:"10002"}}},"100"),/Malformed or misplaced/);
});
test("five-digit postal strings keep leading zeros", () => {
  assert.equal(padZip(601),"00601");
  assert.ok(isZip("00601"));
  assert.equal(isZip("601"),false);
});
