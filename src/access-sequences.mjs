import { MEMORY_BLOCKS, validateGeometry } from "./cache-geometry.mjs";

function validatePatternCapacity(cacheBlocks) {
  validateGeometry(cacheBlocks, 2);
  if (2 * cacheBlocks > MEMORY_BLOCKS) {
    throw new RangeError("Sequential and mid-repeat sequences require at most 512 cache blocks");
  }
}

export function generateSequentialSequence(cacheBlocks) {
  validatePatternCapacity(cacheBlocks);
  const ascending = Array.from({ length: 2 * cacheBlocks }, (_, block) => block);
  return ascending.concat(ascending);
}

export function generateMidRepeatSequence(cacheBlocks) {
  validatePatternCapacity(cacheBlocks);
  const short = Array.from({ length: cacheBlocks }, (_, block) => block);
  const long = Array.from({ length: 2 * cacheBlocks }, (_, block) => block);
  return short.concat(long, long, [...short].reverse(), [...long].reverse(), [...long].reverse());
}

export function generateRandomSequence({ seed } = {}) {
  if (seed !== undefined && (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)) {
    throw new RangeError("Random seed must be an integer from 0 to 4294967295");
  }

  let state = seed;
  const random = seed === undefined ? Math.random : () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  return Array.from({ length: 64 }, () => Math.floor(random() * MEMORY_BLOCKS));
}