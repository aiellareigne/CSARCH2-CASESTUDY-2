import { decodeWordAddress, validateBlockAccess, validateGeometry } from "./cache-geometry.mjs";

export class FullyAssociativeCache {
  #lines = [];
  #cacheBlocks;
  #blockSize;
  #mostRecentIndex;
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

    const tag = block;
    let index = this.#lines.findIndex(line => line.tag === tag);
    const hit = index !== -1;
    let evictedBlock = null;

    if (!hit) {
      index = this.#lines.length;
      if (index === this.#cacheBlocks) {
        index = this.#mostRecentIndex;
        evictedBlock = this.#lines[index].block;
      }
      this.#lines[index] = Object.freeze({ block, tag });
    }
    this.#mostRecentIndex = index;

    const action = hit ? "hit" : evictedBlock === null ? "miss, filled empty line" : `miss, replaced block ${evictedBlock}`;
    const step = ++this.#step;
    const log = `#${step} Block ${block}, offset ${offset}, line ${index}, tag ${tag}: ${action}.`;
    return { step, block, offset, index, tag, hit, evictedBlock, log, snapshot: this.snapshot() };
  }

  snapshot() {
    return Array.from({ length: this.#cacheBlocks }, (_, index) => this.#lines[index] ?? null);
  }
}
