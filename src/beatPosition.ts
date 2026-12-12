export function beatPosition(beats: { index: number }[], index: number) {
  let low = 0, high = beats.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (beats[middle].index <= index) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
