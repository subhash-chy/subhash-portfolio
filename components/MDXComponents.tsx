import Link from "next/link";
import Image, { type ImageProps } from "next/image";
import type { AnchorHTMLAttributes, ElementType, ReactNode } from "react";
import type { IconType } from "react-icons";
import { TiBeaker, TiInfo, TiWarning } from "react-icons/ti";

const linkClass = "text-accent underline underline-offset-2 hover:opacity-80";

interface CustomLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href?: string;
  children: ReactNode;
}

const CustomLink = ({ href = "", children, ...props }: CustomLinkProps) => {
  const isInternalLink = href.startsWith("/") || href.startsWith("#");

  if (isInternalLink) {
    return (
      <Link href={href} className={linkClass} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a
      href={href}
      className={linkClass}
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
};

type CustomImageProps = Omit<ImageProps, "src"> & { src: string };

const CustomImage = ({
  alt = "",
  width = 1200,
  height = 675,
  ...props
}: CustomImageProps) => (
  <Image
    {...props}
    src={props.src}
    alt={alt}
    width={width}
    height={height}
    sizes="(min-width: 768px) 720px, 100vw"
    className="h-auto w-full rounded-md"
    quality={75}
  />
);

interface InfoStyle {
  Icon: IconType;
  color: string;
}

const INFO_STYLES: Record<"danger" | "warning" | "info", InfoStyle> = {
  danger: { Icon: TiWarning, color: "text-danger" },
  warning: { Icon: TiBeaker, color: "text-yellow-600 dark:text-yellow-400" },
  info: { Icon: TiInfo, color: "text-green-600 dark:text-green-400" },
};

interface InfoToneProps {
  danger?: boolean;
  warning?: boolean;
}

const infoTone = ({ danger, warning }: InfoToneProps): InfoStyle => {
  if (danger) return INFO_STYLES.danger;
  if (warning) return INFO_STYLES.warning;
  return INFO_STYLES.info;
};

interface CustomInfoProps extends InfoToneProps {
  title: string;
  children: ReactNode;
}

const CustomInfo = ({ title, danger, warning, children }: CustomInfoProps) => {
  const { Icon, color } = infoTone({ danger, warning });

  return (
    <div className="card my-6 flex flex-col items-start gap-4 p-6 sm:flex-row">
      <Icon aria-hidden="true" className={`size-10 shrink-0 ${color}`} />
      <div className="flex flex-col gap-3">
        <h3 className="text-subsection font-semibold m-0">{title}</h3>
        <div className="flex flex-col gap-3 text-muted">{children}</div>
      </div>
    </div>
  );
};

/**
 * MDX passes a heading's text as children, which these wrappers must forward
 * for the headings to stay accessible (and for rehype-slug ids).
 */
const heading = (Tag: ElementType, className: string) => {
  const Heading = ({ children, ...props }: { children?: ReactNode }) => (
    <Tag className={className} {...props}>
      {children}
    </Tag>
  );
  // `Tag` may be a component rather than an intrinsic string tag, so the name
  // falls back to a generic label instead of interpolating the value itself.
  Heading.displayName = `MDXHeading(${typeof Tag === "string" ? Tag : "Component"})`;
  return Heading;
};

const MDXComponents = {
  img: CustomImage,
  a: CustomLink,
  h1: heading("h1", "relative mt-10 first:mt-0"),
  h2: heading("h2", "relative mt-10"),
  h3: heading("h3", "relative mt-10"),
  h4: heading("h4", "relative mt-8"),
  p: (props: { children?: ReactNode }) => <p className="my-5" {...props} />,
  ul: (props: { children?: ReactNode }) => (
    <ul className="my-5 space-y-2" {...props} />
  ),
  ol: (props: { children?: ReactNode }) => (
    <ol className="my-5 list-decimal space-y-2 ps-5" {...props} />
  ),
  blockquote: (props: { children?: ReactNode }) => (
    <blockquote className="my-6" {...props} />
  ),
   table: (props: { children?: ReactNode }) => (
    <div className="scrollbar-none overflow-x-scroll">
      <table {...props} className="table" />
    </div>
  ),
  thead: (props: { children?: ReactNode }) => <thead {...props} className="border-b border-band" />,
  tbody: (props: { children?: ReactNode }) => <tbody {...props} className="" />,
  tr: (props: { children?: ReactNode }) => <tr {...props} className="" />,
  th: (props: { children?: ReactNode }) => <th {...props} className="border-none whitespace-nowrap" />,
  td: (props: { children?: ReactNode }) => <td {...props} className="border-none" />,
  CustomInfo,
};

export default MDXComponents;
