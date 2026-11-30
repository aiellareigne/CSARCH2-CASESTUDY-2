import { decodeWordAddress, validateBlockAccess, validateGeometry } from "./cache-geometry.mjs";

export class DirectMappedCache {
  #lines = new Map();
  #cacheBlocks;
  #blockSize;
  #step = 0;

  constructor({ cacheBlocks, blockSize }) {
    validateGeometry(cacheBlocks, blockSize);
    this.#cacheBlocks = cacheBlocks;
    this.#blockSize = blockSize;
  }

  accessWord(address) {
    const { block, offset } = decodeWordAddress(address, this.#blockSize);
    return this.accessBlock(block, offset);
  }

  accessBlock(block, offset = 0) {
    validateBlockAccess(block, offset, this.#blockSize);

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
