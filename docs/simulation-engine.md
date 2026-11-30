# Simulation engine and statistics

The Machine 8 engine runs direct mapped and fully associative + MRU against one shared sequence of memory block indices. It supports individual steps and complete runs, retains every trace and snapshot, and calculates all seven required statistics for each algorithm. The core uses JavaScript ES modules and has no third-party dependencies.

## Usage

Save this example in a `.mjs` file at the repository root and run it with `node <filename>.mjs`, or import the same modules from the frontend:

```js
import { SimulationEngine } from "./src/simulation-engine.mjs";
import { generateSequentialSequence } from "./src/access-sequences.mjs";

const engine = new SimulationEngine({
  cacheBlocks: 16,
  blockSize: 16,
  readPolicy: "non-load-through",
  cacheAccessTime: 1,
  memoryAccessTime: 10,
  sequence: generateSequentialSequence(16),
});

const firstStep = engine.step();
console.log(firstStep.directMapped.hit, firstStep.fullyAssociative.hit);

const final = engine.run();
console.log(final.directMapped.statistics);
console.log(final.fullyAssociative.statistics);
console.log(final.directMapped.snapshot);
console.log(final.directMapped.trace.map(access => access.log).join("\n"));

engine.reset();
```

`runSimulation(options)` is a convenience export for `new SimulationEngine(options).run()`.

| Method or property | Behavior |
| --- | --- |
| Constructor | Validates all parameters and the entire sequence, copies the sequence, and initializes two empty caches. |
| `step()` | Processes one shared block request and returns `{ step, block, directMapped, fullyAssociative }`. Returns `null` after completion. |
| `run()` | Processes the remaining requests and returns `getState()`. Calling it again preserves the completed result. |
| `getState()` | Returns parameters, the fixed `memoryBlocks` value, sequence, processed `position`, `done`, and both algorithm results. |
| `reset()` | Preserves parameters and sequence, resets both algorithms including MRU recency, and returns the empty state. |
| `done` | True when every sequence entry has been processed, including an empty sequence. |

Each algorithm result contains `snapshot`, `trace`, and `statistics`. Each trace retains the existing cache access fields and adds `accessTime` and `cumulativeAccessTime` in nanoseconds. Logs include the read policy and access time. Trace records and their snapshots are frozen; other returned containers are copies, so callers cannot change the engine's internal state through them.

The frontend can drive animation with `step()` and use `run()` for a final snapshot. Both paths preserve the complete text trace. UI pause/start controls determine when to call `step()`; animation delays do not affect simulated access times.

## Parameters and sequences

Defaults are 16 cache blocks, 16 words per block, non-load-through, 1 ns cache access, and 10 ns main-memory access per word. The geometry follows the project's recommended sizes. Timing values follow the lecture examples and remain configurable assumptions, with the same values applied to both algorithms.

Cache capacity must be a power of two of at least 4, and block size a power of two of at least 2. Main memory is fixed at 1,024 blocks. Timing values must be finite positive numbers. Read policy must be exactly `"non-load-through"` or `"load-through"`. Invalid sequence entries, including sparse entries, are rejected before either cache processes a request. Timing values that could overflow a run's numeric total are rejected.

The sequence is an array of integer block indices from 0 to 1023. Each entry represents one read request for the word at offset zero of that block; a miss brings the entire block into cache. To change parameters or supply another sequence, construct a new engine.

Import the preset generators from `src/access-sequences.mjs`:

| Generator | Sequence |
| --- | --- |
| `generateSequentialSequence(n)` | `[0 .. 2n-1]` repeated twice, for `4n` requests. |
| `generateMidRepeatSequence(n)` | Let `A = [0 .. n-1]`, `B = [0 .. 2n-1]`. Produces `A + B + B + reverse(A) + reverse(B) + reverse(B)`, for `10n` requests. |
| `generateRandomSequence({ seed } = {})` | Exactly 64 indices from 0 to 1023. An optional unsigned 32-bit seed provides reproducible pseudorandom sequences; omitted seeds use `Math.random()`. |

The first two generators require `n <= 512`, since `2n-1` must fit within main memory. They reject larger capacities rather than silently wrapping or shortening the specified patterns. This generator restriction does not apply to the engine: custom or random sequences can use larger valid caches. Generate a random sequence once and pass it to the engine. Reset reuses the copied sequence rather than generating another one.

## Timing model

Let `C` be cache access time, `T` be main-memory access time per word, and `B` be words per block. Both algorithms use these CPU-visible response latencies:

| Outcome | Access time | With `C = 1 ns`, `T = 10 ns`, `B = 16` |
| --- | --- | --- |
| Hit, either policy | `C` | 1 ns |
| Miss, non-load-through | `C + B*T + C` | 162 ns |
| Miss, load-through | `C + T` | 11 ns |

For non-load-through, the CPU waits for the cache lookup, full block transfer, and final cache read. For load-through, the requested word is forwarded to the CPU after one memory-word transfer, while the remainder of the block is filled. Both policies populate the cache and therefore produce the same hit/miss decisions for the same algorithm and sequence.

This is the simplified latency model from NLec 24, slides 20-22 and 26. Snapshots show completed cache contents after each request. Background fill time, overlap, bandwidth contention, write operations, and stalls between requests are outside this model. In particular, the load-through total measures summed CPU response latencies rather than elapsed hardware execution time or the time until the last background fill completes.

For `N` requests, `H` hits, and `K` misses:

```text
totalMemoryAccessCount   = N
cacheHitCount           = H
cacheMissCount          = K
cacheHitRate            = H / N
cacheMissRate           = K / N
totalMemoryAccessTime   = H*C + K*missTime
averageMemoryAccessTime = totalMemoryAccessTime / N
```

Rates are fractions from 0 to 1; multiply by 100 to display percentages. Times are in nanoseconds. Empty sequences report zero for all seven statistics. Calculations use unrounded JavaScript numbers; round only for display.

### Comparison with the lecture's block totals

NLec 26, slides 10 and 19, uses the sequence `1,7,5,0,2,1,5,6,5,2,2,0`, four cache blocks, two words per block, `C = 1 ns`, and `T = 10 ns`. The engine reproduces its hit counts, final cache contents, and average access times:

| Algorithm | Hits | Misses | Final blocks by line | Average CPU latency | Summed CPU latency |
| --- | --- | --- | --- | --- | --- |
| Direct mapped | 3 | 9 | `[0, 5, 2, 7]` | 16.75 ns | 201 ns |
| Fully associative + MRU | 4 | 8 | `[1, 7, 5, 0]` | 15 ns | 180 ns |

Those slides separately calculate whole-block totals with `H*B*C + K*B*(T+C) + K*C`, obtaining 213 ns and 192 ns. That accounting includes additional word reads for each referenced block. This engine consistently treats each listed block index as one requested-word read: total time is the sum of those request latencies, and average time is that total divided by the number of requests. Consequently, the totals intentionally differ from the slides' whole-block calculation. This assumption should accompany submitted timing results and the comparison analysis.

## Sources

References supplied with the assignment:

- **CSARCH2 Simulation Project 2 - Term 1 AY 2026-2027**, page 3: Machine 8, geometry, required sequences, modes, logs, and seven statistics.
- **NLec 24 - Cache Memory**, slides 20-22 and 26: read policies, miss latencies, and weighted average access time.
- **NLec 25 - Cache Memory_Mapping Function**, slides 7-15 and 18-20: direct and fully associative mapping.
- **NLec 26 - Cache Memory_Replacement Algorithm**, slides 7, 10, and 19: MRU and worked comparison results, including the separate whole-block total convention.