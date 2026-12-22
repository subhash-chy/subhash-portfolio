interface ChipIconProps {
  link: string;
  iconPath: string;
  width?: number | string;
  height?: number | string;
  label?: string;
}

export default function ChipIcon({
  link,
  iconPath,
  width = 30,
  height = 30,
  label = "icon",
}: ChipIconProps) {
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="card inline-flex min-h-11 items-center justify-center px-3 py-2 transition-colors hover:border-neutral-300 dark:hover:border-neutral-700"
    >
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        focusable="false"
      >
        <use width={width} height={height} href={iconPath} />
      </svg>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
