/**
 * Create a blue-green router that sends all traffic to one live environment.
 *
 * @param {string} initialLive
 * @returns {{
 *   route(): string,
 *   switchTo(target: string, healthCheck: (env: string) => Promise<boolean>): Promise<boolean>,
 *   rollback(): string,
 * }}
 */
export function createRouter(initialLive) {
  let live = initialLive;
  let previous = null;

  return {
    route() {
      return live;
    },
    async switchTo(target, healthCheck) {
      let healthy;
      try {
        healthy = (await healthCheck(target)) === true;
      } catch {
        healthy = false;
      }
      if (!healthy) return false;
      previous = live;
      live = target;
      return true;
    },
    rollback() {
      if (previous === null) throw new Error('Nothing to roll back to');
      [live, previous] = [previous, live];
      return live;
    },
  };
}
