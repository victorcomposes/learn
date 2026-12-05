export const tests = [
  { name: 'adds two numbers', run: async (m) => { if (m.add(2, 3) !== 5) throw new Error('expected 5'); } },
  { name: 'adds negatives', run: async (m) => { if (m.add(-2, -3) !== -5) throw new Error('expected -5'); } },
];
