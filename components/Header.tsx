import Image from "next/image";
import { FiSearch } from "react-icons/fi";
import Button from "./Button";
import { cn } from "../utils/cn";
import type { HeaderButtonConfig } from "../types/domain";

interface HeaderProps {
  title: string;
  subtitle?: string;
  paragraphs?: string;
  button?: HeaderButtonConfig;
  /** Shows the profile photo beside the title (home hero only). */
  image?: boolean;
  searchbar?: { placeholder: string };
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  author?: string;
  authorPhoto?: string;
  readTime?: number;
  postCreatedDate?: string;
  /** ISO 8601 form of `postCreatedDate`, used for the `datetime` attribute. */
  postCreatedIso?: string;
  variant?: "default" | "hero";
}

const ProfilePhoto = () => (
  <div className="relative size-32 justify-self-start overflow-hidden rounded-full md:order-2 md:col-span-3 md:justify-self-end">
    <Image
      src="/profile-pic.png"
      alt="Subhash Chaudhary"
      width={256}
      height={256}
      sizes="8rem"
      priority
      fetchPriority="high"
      className="size-full object-cover"
    />
  </div>
);

interface PostBylineProps {
  author: string;
  authorPhoto?: string;
  postCreatedDate?: string;
  /** ISO 8601 form of `postCreatedDate`, for the `datetime` attribute. */
  postCreatedIso?: string;
  readTime?: number;
}

/** Author line with optional avatar, publish date and reading time. */
const PostByline = ({
  author,
  authorPhoto,
  postCreatedDate,
  postCreatedIso,
  readTime = 0,
}: PostBylineProps) => (
  <div className="flex flex-col justify-between gap-4 text-sm md:flex-row md:items-center">
    <div className="flex items-center gap-4">
      {authorPhoto && (
        <span className="relative block size-10 overflow-hidden rounded-full">
          <Image src={authorPhoto} alt="" fill sizes="2.5rem" className="object-cover" />
        </span>
      )}
      <span>{author}</span>
      {postCreatedDate && (
        <>
          <span aria-hidden="true">·</span>
          {/* `dateTime` makes the publish date machine-readable; without it a
              screen reader and a crawler only see a localised string. */}
          <time dateTime={postCreatedIso}>{postCreatedDate}</time>
        </>
      )}
    </div>
    {readTime > 0 && <p>{readTime} min read</p>}
  </div>
);

const HeaderButton = ({ title, href, external, highEmphasis, onClick }: HeaderButtonConfig) => (
  <div>
    {href ? (
      <Button href={href} external={external} highEmphasis={highEmphasis}>
        {title}
      </Button>
    ) : (
      <Button highEmphasis={highEmphasis} onClick={onClick}>
        {title}
      </Button>
    )}
  </div>
);

interface BlogSearchProps {
  placeholder: string;
  searchValue: string;
  onSearchChange?: (value: string) => void;
}

const BlogSearch = ({
  placeholder,
  searchValue,
  onSearchChange,
}: BlogSearchProps) => (
  <search className="max-w-xl">
    <div className="flex items-center gap-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-surface px-3 focus-within:border-neutral-400 dark:focus-within:border-neutral-600">
      <label htmlFor="blog-search" className="sr-only">
        Search blog posts
      </label>
      <input
        id="blog-search"
        type="search"
        name="q"
        value={searchValue}
        onChange={(event) => onSearchChange?.(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        className="min-h-12 w-full bg-transparent py-2 text-ink placeholder:text-muted focus:outline-none"
      />
      <FiSearch aria-hidden="true" className="size-5 shrink-0 text-muted" />
    </div>
  </search>
);

/** Title size differs between the home hero and every other page. */
const titleClass = (variant: HeaderProps["variant"]) =>
  variant === "hero" ? "text-hero" : "text-title";

/**
 * Page-level hero. Renders the single <h1> of each page.
 */
export default function Header({
  title,
  subtitle,
  paragraphs,
  button,
  image = false,
  searchbar,
  searchValue = "",
  onSearchChange,
  author,
  authorPhoto,
  readTime,
  postCreatedDate,
  postCreatedIso,
  variant = "default",
}: HeaderProps) {
  return (
    <section className="bg-band">
      <div className="shell grid grid-cols-1 gap-6 pb-20 pt-6 md:grid-cols-12 md:pt-10">
        {image && <ProfilePhoto />}

        <div className={cn("md:order-1", image ? "md:col-span-9" : "md:col-span-12")}>
          <h1 className={cn("mb-3 leading-tight", titleClass(variant))}>{title}</h1>

          <div className="flex flex-col gap-5">
            {subtitle && <p className="text-muted">{subtitle}</p>}
            {paragraphs && <p className="max-w-[65ch] text-muted">{paragraphs}</p>}

            {author && (
              <PostByline
                author={author}
                authorPhoto={authorPhoto}
                postCreatedDate={postCreatedDate}
                postCreatedIso={postCreatedIso}
                readTime={readTime}
              />
            )}

            {button && <HeaderButton {...button} />}

            {searchbar && (
              <BlogSearch
                placeholder={searchbar.placeholder}
                searchValue={searchValue}
                onSearchChange={onSearchChange}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
