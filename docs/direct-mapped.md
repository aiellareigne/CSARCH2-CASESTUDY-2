# Direct-mapped cache

Use a new cache per run. Both sizes must be powers of two, with at least 4 cache lines and 2 words per block.

```js
import { DirectMappedCache } from "./src/direct-mapped.mjs";

const cache = new DirectMappedCache({ cacheBlocks: 4, blockSize: 2 });
const trace = [0, 1, 4, 1].map(block => cache.accessBlock(block));
// Miss, miss, miss, hit. Block 4 replaces block 0 in line 0.
```

- Use `accessBlock(block)` for project sequences (blocks 0–1023) or `accessWord(address)` for word addresses.
- Compute the line with `block % cacheBlocks` and the tag with `Math.floor(block / cacheBlocks)`. A matching tag in an occupied line gives a hit. A miss loads the block into that line.
- Each access returns the step, block, offset, index, tag, hit flag, evicted block, text log, and snapshot. Each snapshot entry is `{ block, tag }` or `null` for an empty line.

Run tests with `node --test tests/direct-mapped.test.mjs`.
