import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PARAMETERS, SimulationEngine, runSimulation } from "../src/simulation-engine.mjs";
import { generateSequentialSequence, generateMidRepeatSequence, generateRandomSequence } from "../src/access-sequences.mjs";

const algorithms = ["directMapped", "fullyAssociative"];
const create = (options = {}) => new SimulationEngine({ cacheBlocks: 4, blockSize: 2, ...options });
const zeroStatistics = {
  totalMemoryAccessCount: 0,
  cacheHitCount: 0,
  cacheMissCount: 0,
  cacheHitRate: 0,
  cacheMissRate: 0,
  averageMemoryAccessTime: 0,
  totalMemoryAccessTime: 0,
};

test("lecture example reproduces hit counts, final snapshots, and CPU access latencies", () => {
  const sequence = [1, 7, 5, 0, 2, 1, 5, 6, 5, 2, 2, 0];
  const state = create({ sequence }).run();
  assert.deepEqual(state.directMapped.statistics, {
    totalMemoryAccessCount: 12,
    cacheHitCount: 3,
    cacheMissCount: 9,
    cacheHitRate: 0.25,
    cacheMissRate: 0.75,
    averageMemoryAccessTime: 16.75,
    totalMemoryAccessTime: 201,
  });
  assert.deepEqual(state.fullyAssociative.statistics, {
    totalMemoryAccessCount: 12,
    cacheHitCount: 4,
    cacheMissCount: 8,
    cacheHitRate: 4 / 12,
    cacheMissRate: 8 / 12,
    averageMemoryAccessTime: 15,
    totalMemoryAccessTime: 180,
  });
  assert.deepEqual(state.directMapped.snapshot.map(line => line.block), [0, 5, 2, 7]);
  assert.deepEqual(state.fullyAssociative.snapshot.map(line => line.block), [1, 7, 5, 0]);
  for (const name of algorithms) {
    const result = state[name];
    assert.deepEqual(result.trace.map(access => access.block), sequence);
    assert.equal(result.trace.reduce((time, access) => time + access.accessTime, 0), result.statistics.totalMemoryAccessTime);
    assert.equal(result.trace.at(-1).cumulativeAccessTime, result.statistics.totalMemoryAccessTime);
    assert.ok(result.trace.every(access => access.accessTime === (access.hit ? 1 : 22)));
  }
});

test("step advances both caches together and run only processes the remaining requests", () => {
  const engine = create({ sequence: [0, 4, 0] });
  const first = engine.step();
  assert.deepEqual([first.step, first.block, first.directMapped.step, first.fullyAssociative.step], [1, 0, 1, 1]);
  assert.equal(engine.getState().position, 1);
  assert.equal(engine.getState().directMapped.statistics.totalMemoryAccessCount, 1);
  const final = engine.run();
  assert.equal(final.done, true);
  assert.equal(final.position, 3);
  assert.equal(final.directMapped.statistics.totalMemoryAccessTime, 66);
  assert.equal(final.fullyAssociative.statistics.totalMemoryAccessTime, 45);
  assert.deepEqual(first.directMapped.snapshot, [{ block: 0, tag: 0 }, null, null, null]);
  assert.match(final.directMapped.trace[1].log, /replaced block 0.*non-load-through; access time: 22 ns/);
  assert.equal(engine.step(), null);
  assert.deepEqual(engine.run(), final);
});

test("reset clears caches, recency, traces, and statistics while preserving the sequence and parameters", () => {
  const engine = create({ sequence: [0, 1, 0, 4, 5, 0], readPolicy: "load-through" });
  const firstRun = engine.run();
  const reset = engine.reset();
  assert.equal(reset.position, 0);
  assert.equal(reset.done, false);
  assert.deepEqual(reset.sequence, firstRun.sequence);
  assert.deepEqual(reset.parameters, firstRun.parameters);
  for (const name of algorithms) {
    assert.deepEqual(reset[name].snapshot, [null, null, null, null]);
    assert.deepEqual(reset[name].trace, []);
    assert.deepEqual(reset[name].statistics, zeroStatistics);
  }
  assert.deepEqual(engine.run(), firstRun);
});

test("both read policies fill the cache and preserve hits while changing CPU latency", () => {
  const options = { sequence: [0, 0, 4], blockSize: 8, cacheAccessTime: 2, memoryAccessTime: 5 };
  const nonLoadThrough = create(options).run();
  const loadThrough = create({ ...options, readPolicy: "load-through" }).run();
  for (const name of algorithms) {
    const normal = nonLoadThrough[name];
    const early = loadThrough[name];
    assert.deepEqual(normal.snapshot, early.snapshot);
    assert.deepEqual(normal.trace.map(access => access.hit), [false, true, false]);
    assert.deepEqual(early.trace.map(access => access.hit), [false, true, false]);
    assert.deepEqual(normal.trace.map(access => access.accessTime), [44, 2, 44]);
    assert.deepEqual(early.trace.map(access => access.accessTime), [7, 2, 7]);
    assert.equal(normal.statistics.totalMemoryAccessTime, 90);
    assert.equal(normal.statistics.averageMemoryAccessTime, 30);
    assert.equal(early.statistics.totalMemoryAccessTime, 16);
    assert.equal(early.statistics.averageMemoryAccessTime, 16 / 3);
  }
});

test("lecture defaults yield 42 ns versus 11 ns for a four-word read miss", () => {
  for (const [readPolicy, missTime] of [["non-load-through", 42], ["load-through", 11]]) {
    const state = create({ blockSize: 4, sequence: [0, 0], readPolicy }).run();
    for (const name of algorithms) assert.deepEqual(state[name].trace.map(access => access.accessTime), [missTime, 1]);
  }
});

test("official patterned sequences distinguish direct mapped from MRU", () => {
  for (const [sequence, directHits, associativeHits] of [
    [generateSequentialSequence(4), 0, 4],
    [generateMidRepeatSequence(4), 4, 17],
  ]) {
    for (const readPolicy of ["non-load-through", "load-through"]) {
      const state = create({ sequence, readPolicy }).run();
      assert.equal(state.directMapped.statistics.cacheHitCount, directHits);
      assert.equal(state.fullyAssociative.statistics.cacheHitCount, associativeHits);
      for (const name of algorithms) {
        assert.equal(state[name].statistics.totalMemoryAccessCount, sequence.length);
        assert.deepEqual(state[name].trace.map(access => access.block), sequence);
      }
    }
  }
});

test("a generated random sequence is shared and replayed rather than regenerated", () => {
  const sequence = generateRandomSequence({ seed: 42 });
  const engine = create({ sequence });
  const state = engine.run();
  for (const name of algorithms) {
    assert.equal(state[name].statistics.totalMemoryAccessCount, 64);
    assert.deepEqual(state[name].trace.map(access => access.block), sequence);
  }
  engine.reset();
  assert.deepEqual(engine.run(), state);
});

test("empty input has finite zero statistics and recommended default geometry", () => {
  const engine = new SimulationEngine();
  const state = engine.run();
  assert.deepEqual(state.parameters, DEFAULT_PARAMETERS);
  assert.equal(state.memoryBlocks, 1024);
  assert.equal(state.position, 0);
  assert.equal(state.done, true);
  assert.equal(engine.step(), null);
  for (const name of algorithms) {
    assert.equal(state[name].snapshot.length, 16);
    assert.ok(state[name].snapshot.every(line => line === null));
    assert.deepEqual(state[name].statistics, zeroStatistics);
  }
});

test("caller edits cannot change the engine's sequence, statistics, or previous traces", () => {
  const sequence = [0, 4, 0];
  const engine = create({ sequence });
  sequence[1] = 1024;
  engine.step();
  const state = engine.getState();
  state.sequence[1] = -1;
  state.parameters.blockSize = 3;
  state.directMapped.statistics.cacheHitCount = 100;
  state.directMapped.snapshot[0] = null;
  assert.throws(() => { state.directMapped.trace[0].snapshot[0] = null; }, TypeError);
  assert.throws(() => { state.directMapped.trace[0].hit = true; }, TypeError);
  state.directMapped.trace.length = 0;
  const final = engine.run();
  assert.deepEqual(final.sequence, [0, 4, 0]);
  assert.equal(final.parameters.blockSize, 2);
  assert.equal(final.directMapped.statistics.cacheHitCount, 0);
  assert.equal(final.directMapped.trace.length, 3);
});

test("invalid parameters and complete invalid sequences are rejected at initialization", () => {
  for (const options of [{ cacheBlocks: 2 }, { cacheBlocks: 6 }, { blockSize: 1 }, { blockSize: 3 }, { readPolicy: "write-through" }]) {
    assert.throws(() => create(options), RangeError);
  }
  for (const name of ["cacheAccessTime", "memoryAccessTime"]) {
    for (const invalid of [0, -1, NaN, Infinity, "1", null]) {
      assert.throws(() => create({ [name]: invalid }), RangeError);
    }
  }
  for (const sequence of [[0, 1024], [-1], [0.5], [NaN], ["1"], [0, , 1]]) {
    assert.throws(() => create({ sequence }), RangeError);
  }
  for (const sequence of [null, "0,1", new Set([0, 1])]) {
    assert.throws(() => create({ sequence }), TypeError);
  }
  assert.throws(() => create({ memoryAccessTime: Number.MAX_VALUE }), RangeError);
  assert.throws(() => create({ sequence: [0, 1], memoryAccessTime: 5e307 }), RangeError);
});

test("custom sequences can use cache capacities above the preset-generator limit", () => {
  const state = runSimulation({ cacheBlocks: 1024, sequence: [1023, 0, 1023] });
  for (const name of algorithms) {
    assert.equal(state[name].snapshot.length, 1024);
    assert.equal(state[name].statistics.cacheHitCount, 1);
    assert.equal(state[name].statistics.cacheMissCount, 2);
  }
});