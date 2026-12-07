export function median(values) {
  if (values.length === 0) throw new RangeError('The list is empty');
  // Numeric sort on a copy: the default sort compares as text and puts 10 before 9.
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function anchorGap(lowGroup, highGroup) {
  return median(highGroup) - median(lowGroup);
}
