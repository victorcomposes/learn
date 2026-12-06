/**
 * Fan-out on write: save the post once, then push it to every follower's timeline.
 *
 * @param {{ savePost(post: object): void, followersOf(user: string): string[], pushToTimeline(user: string, post: object): void }} store
 * @param {{ id: string, author: string, at: number }} post
 * @returns {number} the number of writes: 1 for the post plus 1 per follower
 */
export function postFanOutOnWrite(store, post) {
  store.savePost(post);
  const followers = store.followersOf(post.author);
  for (const follower of followers) store.pushToTimeline(follower, post);
  return 1 + followers.length;
}

/**
 * Fan-out on read: build a home timeline at read time from the posts of every followee.
 *
 * @param {{ followeesOf(user: string): string[], postsBy(user: string): Array<{ id: string, author: string, at: number }> }} store
 * @param {string} user
 * @param {number} limit
 * @returns {Array<{ id: string, author: string, at: number }>} at most `limit` posts, newest first
 */
export function timelineFanOutOnRead(store, user, limit) {
  const posts = [];
  for (const followee of store.followeesOf(user)) {
    for (const post of store.postsBy(followee)) posts.push(post);
  }
  posts.sort((a, b) => b.at - a.at);
  return posts.slice(0, limit);
}
