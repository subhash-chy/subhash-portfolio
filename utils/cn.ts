/** Joins class names, dropping anything falsy (the usual `clsx` behaviour). */
export const cn = (
  ...classNames: Array<string | false | null | undefined>
): string => classNames.filter(Boolean).join(" ");
