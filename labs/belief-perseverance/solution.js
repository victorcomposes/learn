export function standing(belief, debunked) {
  const gone = new Set(debunked);
  return belief.reasons.filter((r) => !gone.has(r));
}

export function toRecheck(beliefs, debunked) {
  return beliefs.filter((b) => standing(b, debunked).length < b.reasons.length).map((b) => b.id);
}
