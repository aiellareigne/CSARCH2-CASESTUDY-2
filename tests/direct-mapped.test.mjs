import test from "node:test";
import assert from "node:assert/strict";
import { DirectMappedCache } from "../src/direct-mapped.mjs";

const create = (cacheBlocks = 4, blockSize = 2) => new DirectMappedCache({ cacheBlocks, blockSize });

test("cold fill, same-block hit, eviction of block zero, and reload", () => {
  const cache = create();
  const first = cache.accessWord(0);
  assert.deepEqual(first.snapshot, [{ block: 0, tag: 0 }, null, null, null]);
  assert.equal(first.evictedBlock, null);
  assert.equal(cache.accessWord(1).hit, true);
  const conflict = cache.accessBlock(4);
  assert.equal(conflict.evictedBlock, 0);
  assert.equal(conflict.tag, 1);
  assert.match(conflict.log, /#3 .*line 0, tag 1: miss, replaced block 0/);
  assert.equal(cache.accessBlock(0).hit, false);
  assert.equal(first.snapshot[0].block, 0);
});

test("configured geometry maps the last legal word and preserves unrelated lines", () => {
  const cache = create(16, 8);
  cache.accessBlock(0);
  const result = cache.accessWord(8191);
  assert.deepEqual([result.block, result.offset, result.index, result.tag], [1023, 7, 15, 63]);
  assert.equal(result.snapshot.length, 16);
  assert.equal(result.snapshot[0].block, 0);
});

test("invalid configuration and accesses fail before changing cache state", () => {
  for (const args of [[2, 2], [6, 2], [4, 1], [4, 3]]) assert.throws(() => create(...args), RangeError);
  const cache = create();
  for (const block of [-1, 1024, 0.5, NaN]) assert.throws(() => cache.accessBlock(block), RangeError);
  for (const address of [-1, 2048, 0.5]) assert.throws(() => cache.accessWord(address), RangeError);
  assert.equal(cache.accessBlock(0).step, 1);
});
