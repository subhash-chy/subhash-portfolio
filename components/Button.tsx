import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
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

/** Props every variant shares. */
interface BaseProps {
  children: ReactNode;
  loading?: boolean;
  highEmphasis?: boolean;
  className?: string;
}

/** Rendered as an `<a>`; the only variant where `href` exists. */
interface LinkProps
  extends BaseProps,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "className"> {
  href: string;
  /** Opens the link in a new tab, with the matching rel and SR hint. */
  external?: boolean;
}

/** Rendered as a `<button>`. */
interface ActionProps
  extends BaseProps,
    Omit<
      ButtonHTMLAttributes<HTMLButtonElement>,
      "children" | "className" | "type"
    > {
  href?: undefined;
  external?: undefined;
  /** Form submit behaviour; defaults to a non-submitting button. */
  type?: "button" | "submit" | "reset";
}

type ButtonProps = LinkProps | ActionProps;

const isLink = (props: ButtonProps): props is LinkProps =>
  typeof props.href === "string";

/** Label plus the trailing affordance: spinner, arrow, or neither. */
const ButtonContent = ({
  children,
  loading,
  highEmphasis,
}: {
  children: ReactNode;
  loading: boolean;
  highEmphasis: boolean;
}) => (
  <>
    <span>{children}</span>
    {loading ? <Spinner /> : !highEmphasis && <Arrow />}
  </>
);

/**
 * Renders a real <button> by default and a real <a> when `href` is given, so the
 * element always carries the right role, keyboard behaviour and accessible name.
 * Pass `type="submit"` for buttons that submit a form (the default is "button").
 */
export default function Button(props: ButtonProps) {
  const { children, loading = false, highEmphasis = false, className } = props;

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

  if (isLink(props)) {
    const { href, external = false, loading: _loading, highEmphasis: _high, className: _c, children: _ch, ...rest } = props;

    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...rest}
      >
        {content}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    );
  }

  const {
    type = "button",
    disabled = false,
    loading: _loading,
    highEmphasis: _high,
    className: _c,
    children: _ch,
    href: _href,
    external: _ext,
    ...rest
  } = props;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={classes}
      {...rest}
    >
      {content}
    </button>
  );
}
