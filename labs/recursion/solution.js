function check(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be a whole number of 0 or more');
}

/**
 * The factorial of n by recursion.
 *
 * @param {number} n
 * @returns {number}
 */
export function factorial(n) {
  check(n);
  if (n <= 1) return 1;
  return n * factorial(n - 1);
}

/**
 * The factorial of n with an explicit stack of frames and no recursion.
 *
 * @param {number} n
 * @returns {{ value: number, peak: number }}
 */
export function factorialWithStack(n) {
  check(n);
  const stack = [];
  let k = n;
  for (;;) {
    stack.push(k);
    if (k <= 1) break;
    k -= 1;
  }
  const peak = stack.length;
  let value = 1;
  stack.pop();
  while (stack.length > 0) value *= stack.pop();
  return { value, peak };
}
