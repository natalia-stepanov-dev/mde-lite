import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "../src/rng.js";

test("same seed gives same sequence", () => {
  const seqA = Array.from({ length: 5 }, createRng(42));
  const seqB = Array.from({ length: 5 }, createRng(42));
  assert.deepEqual(seqA, seqB);
});

test("different seeds give different sequences", () => {
  const seqA = Array.from({ length: 5 }, createRng(1));
  const seqB = Array.from({ length: 5 }, createRng(2));
  assert.notDeepEqual(seqA, seqB);
});

test("values are in [0, 1) and do not repeat", () => {
  const values = Array.from({ length: 1000 }, createRng(7));
  assert.ok(values.every((v) => v >= 0 && v < 1));
  assert.equal(new Set(values).size, 1000);
});
