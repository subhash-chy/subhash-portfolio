import { CgArrowLongRight } from "react-icons/cg";
import { cn } from "../utils/cn";

const emphasisStyles =
  "bg-accent text-accent-contrast rounded-sm uppercase tracking-wide hover:opacity-90 disabled:opacity-50";

const quietStyles = "text-accent hover:opacity-80 underline-offset-4";

const Spinner = () => <progress className="spinner" aria-label="Loading" />;

const Arrow = () => (
  <CgArrowLongRight
    aria-hidden="true"
    className="mt-0.5 transition-transform group-hover:translate-x-0.5"
  />
);

/** Label plus the trailing affordance: spinner, arrow, or neither. */
const ButtonContent = ({ children, loading, highEmphasis }) => (
  <>
    <span>{children}</span>
    {loading ? <Spinner /> : !highEmphasis && <Arrow />}
  </>
);

const ExternalLink = ({ href, classes, content, props }) => (
  <a
    href={href}
    className={classes}
    {...(props.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    {...props.rest}
  >
    {content}
    {props.external && <span className="sr-only"> (opens in a new tab)</span>}
  </a>
);

/**
 * Renders a real <button> by default and a real <a> when `href` is given, so the
 * element always carries the right role, keyboard behaviour and accessible name.
 * Pass `type="submit"` for buttons that submit a form (the default is "button").
 */
export default function Button({
  children,
  onClick,
  loading = false,
  highEmphasis = false,
  type = "button",
  href,
  external = false,
  className,
  disabled = false,
  ...rest
}) {
  const classes = cn(
    "button-base group",
    highEmphasis ? emphasisStyles : quietStyles,
    loading && "cursor-progress",
    className
  );
  const content = (
    <ButtonContent loading={loading} highEmphasis={highEmphasis}>
      {children}
    </ButtonContent>
  );

  if (href) {
    return (
      <ExternalLink
        href={href}
        classes={classes}
        content={content}
        props={{ external, rest }}
      />
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={classes}
      {...rest}
    >
      {content}
    </button>
  );
}
