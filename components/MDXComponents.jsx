import Image from "next/image";
import Link from "next/link";
import { TiBeaker, TiInfo, TiWarning } from "react-icons/ti";
import FeaturedPosts from "./FeaturedPosts";

const linkClass = "text-accent underline underline-offset-2 hover:opacity-80";

const CustomLink = ({ href = "", children, ...props }) => {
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

const CustomImage = ({ alt = "", width = 1200, height = 675, ...props }) => (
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

const CustomInfo = ({ title, danger, warning, children }) => {
  const Icon = danger ? TiWarning : warning ? TiBeaker : TiInfo;
  const iconColor = danger
    ? "text-danger"
    : warning
      ? "text-yellow-600 dark:text-yellow-400"
      : "text-green-600 dark:text-green-400";

  return (
    <aside className="card my-6 flex flex-col items-start gap-4 p-6 sm:flex-row">
      <Icon aria-hidden="true" className={`size-10 shrink-0 ${iconColor}`} />
      <div className="flex flex-col gap-3">
        <h3 className="text-subsection font-semibold">{title}</h3>
        <div className="flex flex-col gap-3 text-muted">{children}</div>
      </div>
    </aside>
  );
};

const MDXComponents = {
  img: CustomImage,
  a: CustomLink,
  h1: (props) => <h1 className="relative mt-10 first:mt-0" {...props} />,
  h2: (props) => <h2 className="relative mt-10" {...props} />,
  h3: (props) => <h3 className="relative mt-10" {...props} />,
  h4: (props) => <h4 className="relative mt-8" {...props} />,
  p: (props) => <p className="my-5" {...props} />,
  ul: (props) => <ul className="my-5 space-y-2" {...props} />,
  ol: (props) => <ol className="my-5 list-decimal space-y-2 ps-5" {...props} />,
  blockquote: (props) => <blockquote className="my-6" {...props} />,
  CustomInfo,
  FeaturedPosts,
};

export default MDXComponents;
