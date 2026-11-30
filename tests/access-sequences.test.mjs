import test from "node:test";
import assert from "node:assert/strict";
import {
  generateSequentialSequence,
  generateMidRepeatSequence,
  generateRandomSequence,
} from "../src/access-sequences.mjs";

test("sequential sequence matches the project's four-line example", () => {
  assert.deepEqual(generateSequentialSequence(4), [
    0, 1, 2, 3, 4, 5, 6, 7,
    0, 1, 2, 3, 4, 5, 6, 7,
  ]);
});

test("mid-repeat sequence matches all six segments in the project example", () => {
  assert.deepEqual(generateMidRepeatSequence(4), [
    0, 1, 2, 3,
    0, 1, 2, 3, 4, 5, 6, 7,
    0, 1, 2, 3, 4, 5, 6, 7,
    3, 2, 1, 0,
    7, 6, 5, 4, 3, 2, 1, 0,
    7, 6, 5, 4, 3, 2, 1, 0,
  ]);
});

test("patterned sequences scale up to the main-memory boundary", () => {
  for (const cacheBlocks of [16, 512]) {
    const sequential = generateSequentialSequence(cacheBlocks);
    const midRepeat = generateMidRepeatSequence(cacheBlocks);
    assert.equal(sequential.length, 4 * cacheBlocks);
    assert.equal(midRepeat.length, 10 * cacheBlocks);
    assert.equal(Math.max(...sequential), 2 * cacheBlocks - 1);
    assert.equal(Math.max(...midRepeat), 2 * cacheBlocks - 1);
    assert.equal(sequential.at(-1), 2 * cacheBlocks - 1);
    assert.equal(midRepeat.at(-1), 0);
  }
  for (const invalid of [0, 2, 3, 4.5, "4", NaN, Infinity, 1024]) {
    assert.throws(() => generateSequentialSequence(invalid), RangeError);
    assert.throws(() => generateMidRepeatSequence(invalid), RangeError);
  }
});

test("random sequences contain 64 legal indices and can be replayed using a seed", () => {
  const first = generateRandomSequence({ seed: 42 });
  assert.deepEqual(first, generateRandomSequence({ seed: 42 }));
  assert.notDeepEqual(first, generateRandomSequence({ seed: 43 }));
  for (const sequence of [first, generateRandomSequence(), generateRandomSequence({ seed: 0xffffffff }), generateRandomSequence({ seed: 0 })]) {
    assert.equal(sequence.length, 64);
    assert.ok(sequence.every(block => Number.isInteger(block) && block >= 0 && block <= 1023));
  }
  for (const seed of [-1, 0.5, 2 ** 32, NaN, Infinity, "42", null]) {
    assert.throws(() => generateRandomSequence({ seed }), RangeError);
  }
});