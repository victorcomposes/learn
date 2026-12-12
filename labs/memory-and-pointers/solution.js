/**
 * A memory of `size` numbered cells. A free cell holds `undefined`.
 *
 * @param {number} size
 * @returns {{ alloc(value: unknown): number, read(address: number): unknown, write(address: number, value: unknown): void }}
 */
export function createMemory(size) {
  const cells = new Array(size).fill(undefined);
  const check = (address) => {
    if (!Number.isInteger(address) || address < 0 || address >= size) {
      throw new RangeError(`address ${address} is outside 0..${size - 1}`);
    }
  };
  const checkValue = (value) => {
    if (value === undefined) throw new TypeError('undefined marks a free cell and cannot be stored');
  };
  return {
    alloc(value) {
      checkValue(value);
      const address = cells.indexOf(undefined);
      if (address === -1) throw new RangeError('memory is full');
      cells[address] = value;
      return address;
    },
    read(address) {
      check(address);
      return cells[address];
    },
    write(address, value) {
      check(address);
      checkValue(value);
      cells[address] = value;
    },
  };
}

/** Read the address stored in the cell `pointer`, then return the value in that cell. */
export function follow(memory, pointer) {
  const address = memory.read(pointer);
  if (address === null) throw new TypeError('null pointer');
  return memory.read(address);
}

/** Write `value` at the address stored in the cell `pointer`. */
export function writeThrough(memory, pointer, value) {
  const address = memory.read(pointer);
  if (address === null) throw new TypeError('null pointer');
  memory.write(address, value);
}
