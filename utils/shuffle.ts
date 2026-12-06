/** Fisher–Yates shuffle; mutates and returns the same array. */
export const shuffle = <T>(array: T[]): T[] => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    // Both indexes are within bounds by construction (0 <= j <= i < length),
    // which is why the non-null assertions are safe here.
    const current = array[i]!;
    array[i] = array[j]!;
    array[j] = current;
  }

  return array;
};
