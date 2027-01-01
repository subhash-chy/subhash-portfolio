import Link from "next/link";
import Image, { type ImageProps } from "next/image";
import type { AnchorHTMLAttributes, ElementType, ReactNode } from "react";
import type { IconType } from "react-icons";
import { TiBeaker, TiInfo, TiWarning } from "react-icons/ti";
import localFont from "next/font/local";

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

const jetBrainsMono = localFont({
  src: [
    {
      path: "../public/fonts/JetBrains-Mono.woff2",
    }
  ],
  variable: "--font-jetbrains-mono",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
  // Avoids layout shift while the webfont loads.
  adjustFontFallback: "Arial",
  preload: true,
});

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
  thead: (props: { children?: ReactNode }) => <thead {...props} className="text-left border-b border-band" />,
  tbody: (props: { children?: ReactNode }) => <tbody {...props} className="" />,
  tr: (props: { children?: ReactNode }) => <tr {...props} className="" />,
  th: (props: { children?: ReactNode }) => <th {...props} className="border-none whitespace-nowrap" />,
  td: (props: { children?: ReactNode }) => <td {...props} className="border-none" />,

  pre: (props: { children?: ReactNode }) => (
    <pre
      {...props}
      className={`my-0 overflow-x-auto px-4 bg-band leading-0.5 font-mono ${jetBrainsMono.variable} rounded-b-2xl border border-line scrollbar-none`}
    />
  ),
  code: (props: { children?: ReactNode }) => (
    <code
      {...props}
      className="px-[0.3rem] py-[0.2rem] text-sm font-mono  [counter-reset:line] w-85 overflow-x-auto rounded-lg p-4 leading-6 [&>span]:block [&>span]:whitespace-pre [&>span]:before:inline-block [&>span]:before:w-8 [&>span]:before:mr-1 [&>span]:before:pr-4 [&>span]:before:text-right [&>span]:before:select-none [&>span]:before:[counter-increment:line] [&>span]:before:content-[counter(line)] [&>span]:before:text-code-line-number"
    />
  ),
  CustomInfo:
  CustomInfo,
};

export default MDXComponents;
