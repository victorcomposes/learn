function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

const healthy = async () => true;
const unhealthy = async () => false;

export const tests = [
  {
    name: 'All traffic starts on the initial environment',
    run: async (m) => {
      const router = m.createRouter('blue');
      assertEqual(router.route(), 'blue', 'route()');
    },
  },
  {
    name: 'A healthy target goes live after one check of that target',
    run: async (m) => {
      const router = m.createRouter('blue');
      const checked = [];
      const ok = await router.switchTo('green', async (env) => { checked.push(env); return true; });
      assertEqual(ok, true, 'switchTo result');
      assertEqual(checked, ['green'], 'environments health-checked');
      assertEqual(router.route(), 'green', 'route() after the switch');
    },
  },
  {
    name: 'An unhealthy target is refused and blue stays live',
    run: async (m) => {
      const router = m.createRouter('blue');
      const ok = await router.switchTo('green', unhealthy);
      assertEqual(ok, false, 'switchTo result');
      assertEqual(router.route(), 'blue', 'route() after a refused switch');
    },
  },
  {
    name: 'A health check that throws counts as unhealthy',
    run: async (m) => {
      const router = m.createRouter('blue');
      let result;
      try {
        result = await router.switchTo('green', async () => { throw new Error('connection refused'); });
      } catch (err) {
        throw new Error(`switchTo: expected it to resolve false, got a rejection (${err.message})`);
      }
      assertEqual(result, false, 'switchTo result');
      assertEqual(router.route(), 'blue', 'route() after a failed check');
    },
  },
  {
    name: 'Traffic stays on blue while green is being checked',
    run: async (m) => {
      const router = m.createRouter('blue');
      let liveDuringCheck;
      await router.switchTo('green', async () => {
        liveDuringCheck = router.route();
        return true;
      });
      assertEqual(liveDuringCheck, 'blue', 'route() during the health check');
    },
  },
  {
    name: 'rollback() switches back to blue',
    run: async (m) => {
      const router = m.createRouter('blue');
      await router.switchTo('green', healthy);
      assertEqual(router.rollback(), 'blue', 'rollback() result');
      assertEqual(router.route(), 'blue', 'route() after rollback');
    },
  },
  {
    name: 'rollback() before any switch throws and keeps blue live',
    run: async (m) => {
      const router = m.createRouter('blue');
      let threw = false;
      try {
        router.rollback();
      } catch {
        threw = true;
      }
      assertEqual(threw, true, 'rollback() with no previous environment throws');
      assertEqual(router.route(), 'blue', 'route() after the refused rollback');
    },
  },
  {
    name: 'The next release cycles: the rollback target follows each switch',
    run: async (m) => {
      const router = m.createRouter('blue');
      await router.switchTo('green', healthy);
      await router.switchTo('blue', healthy);
      assertEqual(router.route(), 'blue', 'route() after the second release');
      assertEqual(router.rollback(), 'green', 'rollback() after the second release');
    },
  },
];
