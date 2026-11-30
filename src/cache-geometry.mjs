export const MEMORY_BLOCKS = 1024;

function checkSize(name, value, minimum) {
  if (!Number.isSafeInteger(value) || value < minimum || 2 ** Math.floor(Math.log2(value)) !== value) {
    throw new RangeError(`${name} must be a power of two of at least ${minimum}`);
  }
}

export function validateGeometry(cacheBlocks, blockSize) {
  checkSize("cacheBlocks", cacheBlocks, 4);
  checkSize("blockSize", blockSize, 2);
  if (cacheBlocks >= 2 ** 32) throw new RangeError("Cache exceeds snapshot array capacity");
}

export function decodeWordAddress(address, blockSize) {
  if (!Number.isSafeInteger(address) || address < 0) throw new RangeError("Invalid word address");
  return { block: Math.floor(address / blockSize), offset: address % blockSize };
}

export function validateBlockAccess(block, offset, blockSize) {
  if (!Number.isInteger(block) || block < 0 || block >= MEMORY_BLOCKS) {
    throw new RangeError("Memory block must be an integer from 0 to 1023");
  }
  if (!Number.isInteger(offset) || offset < 0 || offset >= blockSize) {
    throw new RangeError("Word offset is outside the block");
  }
}
