# Direct mapped cache

The project sequences contain main-memory **block numbers** from 0 through 1023. Pass each number directly to `accessBlock`. For a word address, use `accessWord`, which divides by the configured words per block to obtain the block number (quotient) and word offset (remainder).

```js
import { DirectMappedCache } from "./src/direct-mapped.mjs";

const cache = new DirectMappedCache({ cacheBlocks: 4, blockSize: 2 });
const trace = [0, 1, 4, 1].map(block => cache.accessBlock(block));
```

Each block maps to exactly one line: the index is the block number modulo the number of cache blocks. The tag is the integer quotient. A populated line with a matching tag gives a hit. A miss installs the requested block at that index. In the example, block 4 evicts block 0 from line 0, and the final read of block 1 still hits line 1.

Each result includes the step (starting at 1), block, word offset (default 0 for block reads), index, tag, hit flag, evicted block number (null if none), text log, and snapshot after the read. Snapshot array positions are cache indices. Empty lines contain null and occupied lines contain immutable block and tag pairs. Earlier snapshots remain valid across later reads. Use a new instance for each simulation run. The engine can count the hit flags and apply its selected read timing policy separately.

Block size and cache line count must be integer powers of two, with minimums of 2 words and 4 lines respectively. Lookup takes constant time. Producing and retaining a full snapshot costs time and space proportional to the number of lines per access.

Run the algorithm tests from the repository root with `node --test tests/direct-mapped.test.mjs`.
