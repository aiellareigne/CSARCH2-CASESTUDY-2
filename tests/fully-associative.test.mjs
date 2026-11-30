import test from "node:test";
import assert from "node:assert/strict";
import { FullyAssociativeCache } from "../src/fully-associative.mjs";

const create = (cacheBlocks = 4, blockSize = 2) => new FullyAssociativeCache({ cacheBlocks, blockSize });

test("blocks that share a direct-mapped index coexist and different words in a block hit", () => {
  const cache = create();
  const first = cache.accessBlock(0);
  assert.equal(first.hit, false);
  assert.deepEqual(first.snapshot, [{ block: 0, tag: 0 }, null, null, null]);

  const second = cache.accessBlock(4);
  assert.deepEqual([second.index, second.tag, second.hit, second.evictedBlock], [1, 4, false, null]);
  assert.match(second.log, /#2 .*line 1, tag 4: miss, filled empty line/);

  const hit = cache.accessWord(1);
  assert.deepEqual([hit.block, hit.offset, hit.index, hit.hit, hit.evictedBlock], [0, 1, 0, true, null]);
  assert.deepEqual(hit.snapshot, second.snapshot);
});

test("a full cache evicts the most recently accessed line, including after a hit or replacement", () => {
  const cache = create();
  for (const block of [0, 4, 8, 12]) assert.equal(cache.accessBlock(block).evictedBlock, null);

  const hit = cache.accessBlock(0);
  assert.equal(hit.hit, true);
  assert.equal(hit.evictedBlock, null);

  const miss = cache.accessBlock(16);
  assert.deepEqual([miss.index, miss.hit, miss.evictedBlock], [0, false, 0]);
  assert.match(miss.log, /#6 .*line 0, tag 16: miss, replaced block 0/);
  assert.deepEqual(miss.snapshot.map(line => line.block), [16, 4, 8, 12]);

  const reload = cache.accessBlock(0);
  assert.deepEqual([reload.index, reload.hit, reload.evictedBlock], [0, false, 16]);
  assert.equal(miss.snapshot[0].block, 16);
});

test("invalid accesses preserve cache state and the final legal word maps to block 1023", () => {
  assert.throws(() => create(6), RangeError);
  assert.throws(() => create(4, 1), RangeError);
  const cache = create(4, 8);
  for (const block of [1, 2, 3, 4]) cache.accessBlock(block);
  const before = cache.snapshot();

  assert.throws(() => cache.accessBlock(1024), RangeError);
  assert.throws(() => cache.accessBlock(1, 8), RangeError);
  assert.throws(() => cache.accessWord(8192), RangeError);
  assert.deepEqual(cache.snapshot(), before);

  const last = cache.accessWord(8191);
  assert.deepEqual([last.step, last.block, last.offset, last.tag, last.evictedBlock], [5, 1023, 7, 1023, 4]);
});
