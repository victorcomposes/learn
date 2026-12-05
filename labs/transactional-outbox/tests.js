function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

async function assertRejects(promise, what) {
  try {
    await promise;
  } catch {
    return;
  }
  throw new Error(`${what}: expected a rejection, got a normal return`);
}

// A fake outbox table. `crashOnMark` makes markSent throw once for that id.
function fakeOutbox(ids, { sent = [], crashOnMark } = {}) {
  const rows = ids.map((id) => ({ id, type: 'OrderPlaced', payload: { orderId: id }, sent: sent.includes(id) }));
  let crashed = false;
  return {
    async unsent() {
      return rows.filter((r) => !r.sent).map(({ id, type, payload }) => ({ id, type, payload }));
    },
    async markSent(id) {
      if (id === crashOnMark && !crashed) {
        crashed = true;
        throw new Error(`relay crashed before marking ${id} sent`);
      }
      rows.find((r) => r.id === id).sent = true;
    },
    unsentIds() {
      return rows.filter((r) => !r.sent).map((r) => r.id);
    },
  };
}

// A fake broker that records every published message.
function fakeBroker({ failOn } = {}) {
  const published = [];
  const publish = async (row) => {
    if (row.id === failOn) throw new Error(`broker unavailable for ${row.id}`);
    published.push({ ...row });
  };
  return { publish, published, ids: () => published.map((r) => r.id) };
}

export const tests = [
  {
    name: 'The relay publishes unsent rows oldest first and marks them sent',
    run: async (m) => {
      const outbox = fakeOutbox(['41', '42', '43']);
      const broker = fakeBroker();
      const count = await m.relayOnce(outbox, broker.publish);
      assertEqual(count, 3, 'rows published');
      assertEqual(broker.ids(), ['41', '42', '43'], 'published ids in order');
      assertEqual(outbox.unsentIds(), [], 'unsent rows after the pass');
      assertEqual(await m.relayOnce(outbox, broker.publish), 0, 'rows published by a second pass');
    },
  },
  {
    name: 'The relay skips rows already sent',
    run: async (m) => {
      const outbox = fakeOutbox(['41', '42'], { sent: ['41'] });
      const broker = fakeBroker();
      await m.relayOnce(outbox, broker.publish);
      assertEqual(broker.ids(), ['42'], 'published ids');
    },
  },
  {
    name: 'A failed publish leaves that row and later rows unsent',
    run: async (m) => {
      const outbox = fakeOutbox(['41', '42', '43']);
      const broker = fakeBroker({ failOn: '42' });
      await assertRejects(m.relayOnce(outbox, broker.publish), 'relayOnce when publishing 42 fails');
      assertEqual(broker.ids(), ['41'], 'published ids (43 must wait behind 42)');
      assertEqual(outbox.unsentIds(), ['42', '43'], 'unsent rows after the failure');
    },
  },
  {
    name: 'The consumer applies a new message and skips its repeat',
    run: async (m) => {
      const processed = new Set();
      const applied = [];
      const apply = async (msg) => { applied.push(msg.id); };
      const msg = { id: '42', type: 'OrderPlaced', payload: { orderId: '42' } };
      assertEqual(await m.handleOnce(msg, processed, apply), true, 'first delivery returns');
      assertEqual(await m.handleOnce({ ...msg }, processed, apply), false, 'second delivery returns');
      assertEqual(applied, ['42'], 'messages applied');
    },
  },
  {
    name: 'The consumer applies different ids once each',
    run: async (m) => {
      const processed = new Set();
      const applied = [];
      const apply = async (msg) => { applied.push(msg.id); };
      for (const id of ['41', '42', '41', '43', '42']) {
        await m.handleOnce({ id, type: 'OrderPlaced', payload: {} }, processed, apply);
      }
      assertEqual(applied, ['41', '42', '43'], 'messages applied');
    },
  },
  {
    name: 'A failed apply is not recorded, so a redelivery applies it',
    run: async (m) => {
      const processed = new Set();
      let calls = 0;
      const flaky = async () => {
        calls++;
        if (calls === 1) throw new Error('billing database down');
      };
      const msg = { id: '42', type: 'OrderPlaced', payload: {} };
      await assertRejects(m.handleOnce(msg, processed, flaky), 'handleOnce when apply throws');
      assertEqual(await m.handleOnce(msg, processed, flaky), true, 'redelivery after a failed apply returns');
      assertEqual(calls, 2, 'apply calls');
    },
  },
  {
    name: 'Relay crash between publish and mark: published twice, applied once',
    run: async (m) => {
      const outbox = fakeOutbox(['42'], { crashOnMark: '42' });
      const broker = fakeBroker();
      await assertRejects(m.relayOnce(outbox, broker.publish), 'relayOnce when it crashes before marking 42');
      assertEqual(outbox.unsentIds(), ['42'], 'unsent rows after the crash');

      await m.relayOnce(outbox, broker.publish);
      assertEqual(broker.ids(), ['42', '42'], 'published ids after the restart');
      assertEqual(outbox.unsentIds(), [], 'unsent rows after the restart');

      const processed = new Set();
      const applied = [];
      for (const msg of broker.published) {
        await m.handleOnce(msg, processed, async (x) => { applied.push(x.id); });
      }
      assertEqual(applied, ['42'], 'messages the consumer applied');
    },
  },
];
