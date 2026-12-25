interface Placed {
  at: number;
}

// The most of these that are in order already, so only the others have to move.
export function longestRise<Item extends Placed>(items: Item[]): Item[] {
  // For every length, the row of that length that ends lowest.
  const ends: { item: Item; before: number }[] = [];
  const steps: { item: Item; before: number }[] = [];
  const lowest: number[] = [];
  items.forEach((item, index) => {
    let low = 0;
    let high = ends.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if ((ends[middle]?.item.at ?? 0) < item.at) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    const step = { item, before: lowest[low - 1] ?? -1 };
    steps.push(step);
    ends[low] = step;
    lowest[low] = index;
  });
  const rise: Item[] = [];
  let step = steps[lowest.at(-1) ?? -1];
  while (step) {
    rise.push(step.item);
    step = steps[step.before];
  }
  return rise.reverse();
}
