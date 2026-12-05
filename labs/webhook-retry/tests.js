function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

// A fake receiver that answers the given statuses in order, and a fake sleep
// that records each wait instead of waiting.
function fakes(statuses) {
  const sent = [];
  const waits = [];
  const send = async (event, attempt) => {
    sent.push({ id: event.id, attempt });
    if (sent.length > statuses.length) throw new Error(`send called ${sent.length} times, only ${statuses.length} answers scripted`);
    return statuses[sent.length - 1];
  };
  const sleep = async (ms) => {
    waits.push(ms);
  };
  return { send, sleep, sent, waits };
}

const event = { id: 'evt_812', type: 'order.paid' };

export const tests = [
  {
    name: '200 on the first attempt: delivered, no wait',
    run: async (m) => {
      const f = fakes([200]);
      const result = await m.deliver(event, { send: f.send, sleep: f.sleep });
      assertEqual(result, { delivered: true, attempts: 1, status: 200 }, 'result');
      assertEqual(f.waits, [], 'waits');
    },
  },
  {
    name: 'The lesson run: 503, wait 2 s, then 200',
    run: async (m) => {
      const f = fakes([503, 200]);
      const result = await m.deliver(event, { send: f.send, sleep: f.sleep });
      assertEqual(result, { delivered: true, attempts: 2, status: 200 }, 'result');
      assertEqual(f.waits, [2000], 'waits');
    },
  },
  {
    name: 'The retry sends the same event id, with attempt numbers 1, 2, 3',
    run: async (m) => {
      const f = fakes([503, 502, 200]);
      await m.deliver(event, { send: f.send, sleep: f.sleep });
      assertEqual(f.sent, [
        { id: 'evt_812', attempt: 1 },
        { id: 'evt_812', attempt: 2 },
        { id: 'evt_812', attempt: 3 },
      ], 'calls to send');
    },
  },
  {
    name: 'Always 503: gives up after 5 attempts, waits double each time',
    run: async (m) => {
      const f = fakes([503, 503, 503, 503, 503]);
      const result = await m.deliver(event, { send: f.send, sleep: f.sleep });
      assertEqual(result, { delivered: false, attempts: 5, status: 503 }, 'result');
      assertEqual(f.waits, [2000, 4000, 8000, 16000], 'waits (none after the last attempt)');
    },
  },
  {
    name: '500 and 502 are retried, then 204',
    run: async (m) => {
      const f = fakes([500, 502, 204]);
      const result = await m.deliver(event, { send: f.send, sleep: f.sleep });
      assertEqual(result, { delivered: true, attempts: 3, status: 204 }, 'result');
      assertEqual(f.waits, [2000, 4000], 'waits');
    },
  },
  {
    name: 'A 400 is final: no retry, no wait',
    run: async (m) => {
      const f = fakes([400, 200]);
      const result = await m.deliver(event, { send: f.send, sleep: f.sleep });
      assertEqual(result, { delivered: false, attempts: 1, status: 400 }, 'result');
      assertEqual(f.waits, [], 'waits');
    },
  },
  {
    name: 'A 501 or a 505 is final: no retry, no wait',
    run: async (m) => {
      for (const status of [501, 505]) {
        const f = fakes([status, 200]);
        const result = await m.deliver(event, { send: f.send, sleep: f.sleep });
        assertEqual(result, { delivered: false, attempts: 1, status }, `result for ${status}`);
        assertEqual(f.waits, [], `waits for ${status}`);
      }
    },
  },
  {
    name: 'maxAttempts and baseDelayMs options are respected',
    run: async (m) => {
      const f = fakes([503, 503, 503]);
      const result = await m.deliver(event, { send: f.send, sleep: f.sleep, maxAttempts: 3, baseDelayMs: 100 });
      assertEqual(result, { delivered: false, attempts: 3, status: 503 }, 'result');
      assertEqual(f.waits, [100, 200], 'waits');
    },
  },
];
