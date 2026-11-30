import { MEMORY_BLOCKS, validateBlockAccess, validateGeometry } from "./cache-geometry.mjs";
import { DirectMappedCache } from "./direct-mapped.mjs";
import { FullyAssociativeCache } from "./fully-associative.mjs";

export const DEFAULT_PARAMETERS = Object.freeze({
  cacheBlocks: 16,
  blockSize: 16,
  readPolicy: "non-load-through",
  cacheAccessTime: 1,
  memoryAccessTime: 10,
});

function validateParameters({
  cacheBlocks = DEFAULT_PARAMETERS.cacheBlocks,
  blockSize = DEFAULT_PARAMETERS.blockSize,
  readPolicy = DEFAULT_PARAMETERS.readPolicy,
  cacheAccessTime = DEFAULT_PARAMETERS.cacheAccessTime,
  memoryAccessTime = DEFAULT_PARAMETERS.memoryAccessTime,
}) {
  validateGeometry(cacheBlocks, blockSize);
  if (readPolicy !== "non-load-through" && readPolicy !== "load-through") {
    throw new RangeError("Read policy must be non-load-through or load-through");
  }
  for (const [name, value] of Object.entries({ cacheAccessTime, memoryAccessTime })) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError(`${name} must be a finite positive number in nanoseconds`);
    }
  }
  return Object.freeze({ cacheBlocks, blockSize, readPolicy, cacheAccessTime, memoryAccessTime });
}

function statistics(run, hitTime, missTime) {
  const totalMemoryAccessCount = run.trace.length;
  const cacheHitCount = run.hits;
  const cacheMissCount = totalMemoryAccessCount - cacheHitCount;
  const totalMemoryAccessTime = cacheHitCount * hitTime + cacheMissCount * missTime;
  return {
    totalMemoryAccessCount,
    cacheHitCount,
    cacheMissCount,
    cacheHitRate: totalMemoryAccessCount ? cacheHitCount / totalMemoryAccessCount : 0,
    cacheMissRate: totalMemoryAccessCount ? cacheMissCount / totalMemoryAccessCount : 0,
    averageMemoryAccessTime: totalMemoryAccessCount ? totalMemoryAccessTime / totalMemoryAccessCount : 0,
    totalMemoryAccessTime,
  };
}

export class SimulationEngine {
  #parameters;
  #sequence;
  #hitTime;
  #missTime;
  #position = 0;
  #runs;

  constructor({ sequence = [], ...parameters } = {}) {
    this.#parameters = validateParameters(parameters);
    if (!Array.isArray(sequence)) throw new TypeError("Sequence must be an array of memory block indices");
    const blocks = Array.from(sequence);
    for (const block of blocks) validateBlockAccess(block, 0, this.#parameters.blockSize);
    this.#sequence = Object.freeze(blocks);

    const { blockSize, readPolicy, cacheAccessTime, memoryAccessTime } = this.#parameters;
    this.#hitTime = cacheAccessTime;
    this.#missTime = readPolicy === "load-through"
      ? cacheAccessTime + memoryAccessTime
      : 2 * cacheAccessTime + blockSize * memoryAccessTime;
    if (!Number.isFinite(this.#missTime) || !Number.isFinite(blocks.length * this.#missTime)) {
      throw new RangeError("Timing parameters exceed the finite simulation time range");
    }
    this.reset();
  }

  get done() {
    return this.#position === this.#sequence.length;
  }

  step() {
    if (this.done) return null;
    const block = this.#sequence[this.#position];
    const step = this.#position + 1;
    const result = { step, block };

    for (const [name, run] of Object.entries(this.#runs)) {
      const access = run.cache.accessBlock(block);
      if (access.hit) run.hits++;
      const accessTime = access.hit ? this.#hitTime : this.#missTime;
      const cumulativeAccessTime = run.hits * this.#hitTime + (step - run.hits) * this.#missTime;
      const record = Object.freeze({
        ...access,
        snapshot: Object.freeze(access.snapshot),
        accessTime,
        cumulativeAccessTime,
        log: `${access.log} Read policy: ${this.#parameters.readPolicy}; access time: ${accessTime} ns.`,
      });
      run.trace.push(record);
      result[name] = record;
    }

    this.#position = step;
    return Object.freeze(result);
  }

  run() {
    while (!this.done) this.step();
    return this.getState();
  }

  reset() {
    this.#position = 0;
    this.#runs = {
      directMapped: { cache: new DirectMappedCache(this.#parameters), hits: 0, trace: [] },
      fullyAssociative: { cache: new FullyAssociativeCache(this.#parameters), hits: 0, trace: [] },
    };
    return this.getState();
  }

  getState() {
    const state = {
      parameters: { ...this.#parameters },
      memoryBlocks: MEMORY_BLOCKS,
      sequence: [...this.#sequence],
      position: this.#position,
      done: this.done,
    };
    for (const [name, run] of Object.entries(this.#runs)) {
      state[name] = {
        snapshot: run.cache.snapshot(),
        trace: [...run.trace],
        statistics: statistics(run, this.#hitTime, this.#missTime),
      };
    }
    return state;
  }
}

export function runSimulation(options) {
  return new SimulationEngine(options).run();
}