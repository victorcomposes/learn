/**
 * The factorial of n by recursion.
 *
 * - The base case is `n <= 1`, which returns 1. So `0!` is 1.
 * - Every other call returns `n * factorial(n - 1)`.
 * - Throw a `RangeError` when `n` is not a whole number of 0 or more.
 *
 * @param {number} n
 * @returns {number} n!
 */
export function factorial(n) {
  throw new Error('Not implemented');
}

/**
 * The factorial of n with an explicit stack of frames and no recursion.
 *
 * - Push one frame for each call `n, n - 1, ..., 1` onto an array. A call for 0 pushes one frame, 0.
 * - Then pop the frames and multiply on the way back.
 * - Return `{ value, peak }`, where `peak` is the largest number of frames on the stack.
 * - Throw a `RangeError` when `n` is not a whole number of 0 or more.
 *
 * @param {number} n
 * @returns {{ value: number, peak: number }}
 */
export function factorialWithStack(n) {
  throw new Error('Not implemented');
}
