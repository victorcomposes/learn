function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

// An in-memory store that counts its own calls. `follows` is a list of [follower, followee] pairs.
// `seed` posts are stored up front and are not counted as writes.
function fakeStore(follows, seed = []) {
  const posts = seed.map((p) => ({ ...p }));
  const timelines = new Map();
  const calls = { savePost: 0, pushToTimeline: 0, postsBy: 0 };
  return {
    calls,
    followersOf: (user) => follows.filter(([, b]) => b === user).map(([a]) => a),
    followeesOf: (user) => follows.filter(([a]) => a === user).map(([, b]) => b),
    savePost(post) {
      calls.savePost++;
      posts.push({ ...post });
    },
    pushToTimeline(user, post) {
      calls.pushToTimeline++;
      timelines.set(user, [{ ...post }, ...(timelines.get(user) ?? [])]);
    },
    postsBy(user) {
      calls.postsBy++;
      return posts.filter((p) => p.author === user).sort((a, b) => b.at - a.at).map((p) => ({ ...p }));
    },
    timelineIds: (user) => (timelines.get(user) ?? []).map((p) => p.id),
    writes: () => calls.savePost + calls.pushToTimeline,
  };
}

const ids = (posts) => posts.map((p) => p.id);

export const tests = [
  {
    name: 'Fan-out on write saves the post once and pushes it to each follower',
    run: async (m) => {
      const store = fakeStore([['ben', 'ada'], ['cy', 'ada'], ['dee', 'ada']]);
      const writes = m.postFanOutOnWrite(store, { id: 'p9', author: 'ada', at: 9 });
      assertEqual(writes, 4, 'returned write count');
      assertEqual(store.calls.savePost, 1, 'savePost calls');
      assertEqual([store.timelineIds('ben'), store.timelineIds('cy'), store.timelineIds('dee')], [['p9'], ['p9'], ['p9']], 'timelines of ben, cy, dee');
      assertEqual(store.timelineIds('ada'), [], "the author's own timeline");
    },
  },
  {
    name: 'An author with no followers costs one write',
    run: async (m) => {
      const store = fakeStore([['ben', 'ada']]);
      assertEqual(m.postFanOutOnWrite(store, { id: 'p1', author: 'eve', at: 1 }), 1, 'returned write count');
      assertEqual(store.writes(), 1, 'writes the store saw');
    },
  },
  {
    name: 'A big account costs one write per follower',
    run: async (m) => {
      const follows = Array.from({ length: 10000 }, (_, i) => [`u${i}`, 'citynews']);
      const store = fakeStore(follows);
      const writes = m.postFanOutOnWrite(store, { id: 'p10', author: 'citynews', at: 10 });
      assertEqual(writes, 10001, 'returned write count for 10,000 followers');
      assertEqual(store.writes(), 10001, 'writes the store saw');
    },
  },
  {
    name: "Fan-out on read merges followees' posts newest first",
    run: async (m) => {
      const store = fakeStore(
        [['ben', 'ada'], ['ben', 'cy'], ['ben', 'citynews']],
        [
          { id: 'a1', author: 'ada', at: 1 },
          { id: 'c4', author: 'cy', at: 4 },
          { id: 'n6', author: 'citynews', at: 6 },
          { id: 'a7', author: 'ada', at: 7 },
          { id: 'x8', author: 'eve', at: 8 },
          { id: 'c9', author: 'cy', at: 9 },
        ],
      );
      assertEqual(ids(m.timelineFanOutOnRead(store, 'ben', 10)), ['c9', 'a7', 'n6', 'c4', 'a1'], "ben's timeline");
    },
  },
  {
    name: 'Fan-out on read returns at most limit posts',
    run: async (m) => {
      const store = fakeStore(
        [['ben', 'ada'], ['ben', 'cy']],
        [
          { id: 'a1', author: 'ada', at: 1 },
          { id: 'c2', author: 'cy', at: 2 },
          { id: 'a3', author: 'ada', at: 3 },
        ],
      );
      assertEqual(ids(m.timelineFanOutOnRead(store, 'ben', 2)), ['a3', 'c2'], "ben's timeline with limit 2");
    },
  },
  {
    name: 'Fan-out on read queries once per followee and writes nothing',
    run: async (m) => {
      const store = fakeStore([['ben', 'ada'], ['ben', 'cy'], ['ben', 'citynews'], ['cy', 'ada']], [{ id: 'a1', author: 'ada', at: 1 }]);
      m.timelineFanOutOnRead(store, 'ben', 10);
      assertEqual(store.calls.postsBy, 3, 'postsBy calls for 3 followees');
      assertEqual(store.writes(), 0, 'writes during a read');
    },
  },
  {
    name: 'Both designs build the same timeline',
    run: async (m) => {
      const follows = [['ben', 'ada'], ['ben', 'cy'], ['dee', 'cy']];
      const posts = [
        { id: 'a1', author: 'ada', at: 1 },
        { id: 'c2', author: 'cy', at: 2 },
        { id: 'x3', author: 'eve', at: 3 },
        { id: 'a4', author: 'ada', at: 4 },
      ];
      const onWrite = fakeStore(follows);
      for (const post of posts) m.postFanOutOnWrite(onWrite, post);
      const onRead = fakeStore(follows, posts);
      assertEqual(ids(m.timelineFanOutOnRead(onRead, 'ben', 10)), onWrite.timelineIds('ben'), 'fan-out on read compared with fan-out on write');
      assertEqual(onWrite.timelineIds('ben'), ['a4', 'c2', 'a1'], "ben's precomputed timeline");
    },
  },
  {
    name: 'A user who follows nobody gets an empty timeline',
    run: async (m) => {
      const store = fakeStore([['ben', 'ada']], [{ id: 'a1', author: 'ada', at: 1 }]);
      assertEqual(m.timelineFanOutOnRead(store, 'zoe', 10), [], "zoe's timeline");
    },
  },
];
