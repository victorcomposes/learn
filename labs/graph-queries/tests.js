function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

const e = (from, to, label = 'MEMBER_OF') => ({ from, to, label });

// The graph from the lesson, with the membership cycle team > eng > staff > team.
const lessonEdges = [
  e('alice', 'team'),
  e('team', 'eng'),
  e('eng', 'payroll', 'CAN_READ'),
  e('eng', 'staff'),
  e('staff', 'team'),
];

export const tests = [
  {
    name: 'The lesson graph: follows MEMBER_OF only, ends despite the cycle',
    run: async (m) => {
      assertEqual(m.reachable('alice', lessonEdges, 'MEMBER_OF'), ['team', 'eng', 'staff'], 'reachable from alice');
    },
  },
  {
    name: 'The result is breadth-first, not depth-first',
    run: async (m) => {
      const edges = [e('a', 'b'), e('a', 'c'), e('b', 'd'), e('c', 'f')];
      assertEqual(m.reachable('a', edges, 'MEMBER_OF'), ['b', 'c', 'd', 'f'], 'reachable from a, hop 1 before hop 2');
    },
  },
  {
    name: 'A cycle back to start ends, and start is not included',
    run: async (m) => {
      const edges = [e('a', 'b'), e('b', 'c'), e('c', 'a')];
      assertEqual(m.reachable('a', edges, 'MEMBER_OF'), ['b', 'c'], 'reachable from a');
      assertEqual(m.reachable('a', [e('a', 'a')], 'MEMBER_OF'), [], 'reachable over a self-loop');
    },
  },
  {
    name: 'A vertex reached by two paths appears once',
    run: async (m) => {
      const edges = [e('a', 'b'), e('a', 'c'), e('b', 'd'), e('c', 'd'), e('d', 'x')];
      assertEqual(m.reachable('a', edges, 'MEMBER_OF'), ['b', 'c', 'd', 'x'], 'reachable from a');
    },
  },
  {
    name: 'Edges are followed only in their direction',
    run: async (m) => {
      const edges = [e('x', 'a'), e('a', 'b'), e('y', 'b')];
      assertEqual(m.reachable('a', edges, 'MEMBER_OF'), ['b'], 'reachable from a');
    },
  },
  {
    name: 'Other labels are ignored, even on the way',
    run: async (m) => {
      const edges = [e('a', 'b', 'CAN_READ'), e('a', 'c'), e('c', 'd', 'CAN_READ'), e('c', 'e')];
      assertEqual(m.reachable('a', edges, 'MEMBER_OF'), ['c', 'e'], 'MEMBER_OF from a');
      assertEqual(m.reachable('a', edges, 'CAN_READ'), ['b'], 'CAN_READ from a');
    },
  },
  {
    name: 'A vertex with no edges reaches nothing',
    run: async (m) => {
      assertEqual(m.reachable('zoe', lessonEdges, 'MEMBER_OF'), [], 'reachable from zoe');
      assertEqual(m.reachable('a', [], 'MEMBER_OF'), [], 'reachable with no edges');
    },
  },
];
