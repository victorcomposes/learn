/**
 * A dynamic array that doubles its block when full and counts the values it copies.
 *
 * @param {number} initialCapacity
 */
export function createDynamicArray(initialCapacity) {
  if (!Number.isInteger(initialCapacity) || initialCapacity < 1) {
    throw new RangeError(`initialCapacity must be a whole number of at least 1, got ${initialCapacity}`);
  }
  let block = new Array(initialCapacity);
  let size = 0;
  let copies = 0;
  const grow = () => {
    const bigger = new Array(block.length * 2);
    for (let i = 0; i < size; i++) {
      bigger[i] = block[i];
      copies++;
    }
    block = bigger;
  };
  return {
    append(x) {
      if (size === block.length) grow();
      block[size++] = x;
    },
    get(i) {
      if (!Number.isInteger(i) || i < 0 || i >= size) throw new RangeError(`index ${i} is outside 0..${size - 1}`);
      return block[i];
    },
    size: () => size,
    capacity: () => block.length,
    copies: () => copies,
  };
}
