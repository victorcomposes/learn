export function isDominated(a, b) {
  const atLeastAsGood = b.price <= a.price && b.size >= a.size;
  const strictlyBetter = b.price < a.price || b.size > a.size;
  return atLeastAsGood && strictlyBetter;
}

export function coverDecoys(options) {
  if (options.length === 0) throw new RangeError('The list is empty');
  return options.filter((a) => !options.some((b) => isDominated(a, b))).map((o) => o.id);
}
