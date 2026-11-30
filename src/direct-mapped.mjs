const MEMORY_BLOCKS = 1024;

function checkSize(name, value, minimum) {
  if (!Number.isSafeInteger(value) || value < minimum || 2 ** Math.floor(Math.log2(value)) !== value) {
    throw new RangeError(`${name} must be a power of two of at least ${minimum}`);
  }
}

export class DirectMappedCache {
  #lines = new Map();
  #cacheBlocks;
  #blockSize;
  #step = 0;

  constructor({ cacheBlocks, blockSize }) {
    checkSize("cacheBlocks", cacheBlocks, 4);
    checkSize("blockSize", blockSize, 2);
    if (cacheBlocks >= 2 ** 32) throw new RangeError("Cache exceeds snapshot array capacity");
    this.#cacheBlocks = cacheBlocks;
    this.#blockSize = blockSize;
  }

  accessWord(address) {
    if (!Number.isSafeInteger(address) || address < 0) throw new RangeError("Invalid word address");
    return this.accessBlock(Math.floor(address / this.#blockSize), address % this.#blockSize);
  }

  accessBlock(block, offset = 0) {
    if (!Number.isInteger(block) || block < 0 || block >= MEMORY_BLOCKS) {
      throw new RangeError("Memory block must be an integer from 0 to 1023");
    }
    if (!Number.isInteger(offset) || offset < 0 || offset >= this.#blockSize) {
      throw new RangeError("Word offset is outside the block");
    }

    const index = block % this.#cacheBlocks;
    const tag = Math.floor(block / this.#cacheBlocks);
    const previous = this.#lines.get(index);
    const hit = previous?.tag === tag;
    if (!hit) this.#lines.set(index, Object.freeze({ block, tag }));

    const evictedBlock = hit ? null : previous?.block ?? null;
    const action = hit ? "hit" : previous ? `miss, replaced block ${previous.block}` : "miss, filled empty line";
    const step = ++this.#step;
    const log = `#${step} Block ${block}, offset ${offset} maps to line ${index}, tag ${tag}: ${action}.`;
    return { step, block, offset, index, tag, hit, evictedBlock, log, snapshot: this.snapshot() };
  }

  snapshot() {
    return Array.from({ length: this.#cacheBlocks }, (_, index) => this.#lines.get(index) ?? null);
  }
}
