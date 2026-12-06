/** Fisher–Yates shuffle; mutates and returns the same array. */
export const shuffle = <T>(array: T[]): T[] => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    // `noUncheckedIndexedAccess` widens both reads to `T | undefined`, so the
    // swap is skipped rather than asserted: `i` and `j` are in bounds by
    // construction, and the guard keeps that true without a non-null assertion.
    const current = array[i];
    const target = array[j];
    if (current === undefined || target === undefined) continue;

    array[i] = target;
    array[j] = current;
  }

  return array;
};
