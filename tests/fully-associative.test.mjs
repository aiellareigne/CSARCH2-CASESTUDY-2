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

test("configured capacity and block size carry through allocation, snapshots, and trace logs", () => {
  const cache = create(8, 16);
  const fills = Array.from({ length: 8 }, (_, index) => cache.accessWord(index * 16));

  for (const [index, fill] of fills.entries()) {
    assert.equal(fill.index, index);
    assert.equal(fill.hit, false);
    assert.equal(fill.evictedBlock, null);
    assert.equal(fill.snapshot.length, 8);
    assert.deepEqual(fill.snapshot.slice(index + 1), Array(7 - index).fill(null));
  }

  const filled = fills.at(-1);
  const hit = cache.accessWord(47);
  const replacement = cache.accessWord(143);
  assert.deepEqual(hit.snapshot, filled.snapshot);
  assert.equal(hit.log, "#9 Block 2, offset 15, line 2, tag 2: hit.");
  assert.equal(replacement.evictedBlock, 2);
  assert.equal(replacement.log, "#10 Block 8, offset 15, line 2, tag 8: miss, replaced block 2.");
  assert.deepEqual(replacement.snapshot.map(line => line.block), [0, 1, 8, 3, 4, 5, 6, 7]);
  assert.equal(filled.snapshot[2].block, 2);
});

test("mixed access traces agree with a reference cache ordered by recency", () => {
  for (const [cacheBlocks, blockSize] of [[4, 2], [8, 16], [32, 8]]) {
    const cache = create(cacheBlocks, blockSize);
    const linesByBlock = new Map();
    let state = 42;

    for (let step = 1; step <= 512; step++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const block = (state >>> 16) % (cacheBlocks * 3);
      const offset = state % blockSize;
      const context = `${cacheBlocks} lines, ${blockSize} words per block, step ${step}`;

      // The reference model keeps resident blocks in least-to-most-recent order.
      const hit = linesByBlock.has(block);
      let index = linesByBlock.size;
      let evictedBlock = null;
      if (hit) {
        index = linesByBlock.get(block);
        linesByBlock.delete(block);
      } else if (linesByBlock.size === cacheBlocks) {
        evictedBlock = Array.from(linesByBlock.keys()).at(-1);
        index = linesByBlock.get(evictedBlock);
        linesByBlock.delete(evictedBlock);
      }
      linesByBlock.set(block, index);

      const result = step % 2 === 0
        ? cache.accessWord(block * blockSize + offset)
        : cache.accessBlock(block, offset);
      assert.deepEqual(
        [result.step, result.block, result.offset, result.index, result.tag, result.hit, result.evictedBlock],
        [step, block, offset, index, block, hit, evictedBlock],
        context,
      );

      const snapshot = Array(cacheBlocks).fill(null);
      for (const [residentBlock, line] of linesByBlock) {
        snapshot[line] = { block: residentBlock, tag: residentBlock };
      }
      assert.deepEqual(result.snapshot, snapshot, context);
    }
  }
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
