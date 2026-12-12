/**
 * An array with a fixed number of cells. Insert and remove move values one cell at a time.
 *
 * @param {number} capacity
 */
export function createFixedArray(capacity) {
  const cells = new Array(capacity);
  let size = 0;
  const check = (i, max) => {
    if (!Number.isInteger(i) || i < 0 || i > max) throw new RangeError(`index ${i} is outside 0..${max}`);
  };
  const room = () => {
    if (size === capacity) throw new RangeError(`all ${capacity} cells are in use`);
  };
  return {
    size: () => size,
    get(i) { check(i, size - 1); return cells[i]; },
    append(x) { room(); cells[size++] = x; },
    insert(i, x) {
      room();
      check(i, size);
      for (let k = size - 1; k >= i; k--) cells[k + 1] = cells[k];
      cells[i] = x;
      size++;
      return size - 1 - i;
    },
    remove(i) {
      check(i, size - 1);
      for (let k = i + 1; k < size; k++) cells[k - 1] = cells[k];
      size--;
      cells[size] = undefined;
      return size - i;
    },
    toArray: () => cells.slice(0, size),
  };
}
