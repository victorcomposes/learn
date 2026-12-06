/**
 * Fan-out on write: save the post once, then push it to every follower's timeline.
 *
 * - Call `store.savePost(post)` once.
 * - For each id in `store.followersOf(post.author)`, call `store.pushToTimeline(follower, post)`.
 * - Return the number of writes: 1 for the post plus 1 per follower.
 *
 * @param {{ savePost(post: object): void, followersOf(user: string): string[], pushToTimeline(user: string, post: object): void }} store
 * @param {{ id: string, author: string, at: number }} post
 * @returns {number} the number of writes
 */
export function postFanOutOnWrite(store, post) {
  throw new Error('Not implemented');
}

/**
 * Fan-out on read: build a home timeline at read time from the posts of every followee.
 *
 * - Call `store.postsBy(followee)` once for each id in `store.followeesOf(user)`.
 * - Merge all those posts newest first: a larger `at` is newer.
 * - Return the first `limit` posts. Write nothing to the store.
 *
 * @param {{ followeesOf(user: string): string[], postsBy(user: string): Array<{ id: string, author: string, at: number }> }} store
 * @param {string} user
 * @param {number} limit
 * @returns {Array<{ id: string, author: string, at: number }>} at most `limit` posts, newest first
 */
export function timelineFanOutOnRead(store, user, limit) {
  throw new Error('Not implemented');
}
