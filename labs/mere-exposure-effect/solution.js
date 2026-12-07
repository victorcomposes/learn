function pickBy(options, field) {
  if (options.length === 0) throw new RangeError('The list is empty');
  let best = options[0];
  for (const o of options.slice(1)) {
    if (o[field] > best[field]) best = o;
  }
  return best.id;
}

export function pickByScore(options) {
  return pickBy(options, 'score');
}

export function familiarityPick(options) {
  return pickBy(options, 'timesSeen');
}
