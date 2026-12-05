/**
 * Create a blue-green router that sends all traffic to one live environment.
 *
 * Returns an object with three methods:
 *
 * - `route()`: the name of the live environment, for example `'blue'`.
 * - `switchTo(target, healthCheck)`: `await healthCheck(target)` first, while
 *   traffic stays on the current live environment. If it resolves `true`,
 *   make `target` live, remember the old live environment as the rollback
 *   target, and resolve `true`. If it resolves `false` or throws, change
 *   nothing and resolve `false`.
 * - `rollback()`: switch back to the previous live environment and return its
 *   name. The environment you leave becomes the new rollback target. Throw an
 *   `Error` if no switch has happened yet.
 *
 * @param {string} initialLive
 * @returns {{
 *   route(): string,
 *   switchTo(target: string, healthCheck: (env: string) => Promise<boolean>): Promise<boolean>,
 *   rollback(): string,
 * }}
 */
export function createRouter(initialLive) {
  return {
    route() {
      throw new Error('Not implemented');
    },
    async switchTo(target, healthCheck) {
      throw new Error('Not implemented');
    },
    rollback() {
      throw new Error('Not implemented');
    },
  };
}
