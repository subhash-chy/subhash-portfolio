import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { shuffle } from "../utils/shuffle";
import type { PostEdge, PostNode } from "../types/domain";

const MAX_FEATURED_POSTS = 3;

const PostItem = ({ node, index }: { node: PostNode; index: number }) => (
  <li className="border-b border-line">
    <Link
      href={`/blog/${node.slug}`}
      className="flex min-h-14 items-center gap-3 py-4 transition-colors hover:text-accent"
    >
      <span aria-hidden="true" className="text-muted">
        {String(index + 1).padStart(2, "0")}.
      </span>
      <span className="font-medium">{node.title}</span>
    </Link>
  </li>
);

const Intro = ({ isArticlePage }: { isArticlePage: boolean }) => (
  <>
    <p className="max-w-[65ch] text-muted">
      See my random blog posts. Every time you refresh the page, a new random
      selection appears.
    </p>
    <p className="max-w-[65ch] italic text-muted">
      Want to publish your blog post on my site? Contact me from the contact page or
      send me a mail directly.
    </p>
    <span className="sr-only">{isArticlePage ? "Similar blogs" : "Read blogs"}</span>
  </>
);

/**
 * Posts are fetched at build time (see getStaticProps in the pages) and shuffled
 * after mount, so the markup server-rendered and the first client render match
 * (no hydration mismatch) while every visit still shows a different selection.
 */
interface FeaturedPostsProps {
  posts?: PostEdge[];
}

export default function FeaturedPosts({ posts = [] }: FeaturedPostsProps) {
  const router = useRouter();

  const isArticlePage = router.pathname === "/blog/[slug]";
  // `slug` is a catch-all param, so it can be string | string[] | undefined.
  const rawSlug = isArticlePage ? router.query.slug : undefined;
  const currentSlug = typeof rawSlug === "string" ? rawSlug : undefined;
  const selectPosts = () => posts.filter(({ node }) => node.slug !== currentSlug);

  // First render is deterministic (so hydration matches), then the list is
  // reshuffled in an effect to give each visit a different selection.
  const [featured, setFeatured] = useState(() =>
    selectPosts().slice(0, MAX_FEATURED_POSTS)
  );

  useEffect(() => {
    setFeatured(shuffle(selectPosts()).slice(0, MAX_FEATURED_POSTS));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts, currentSlug]);

  if (!posts.length) return null;

  return (
    <section aria-labelledby="featured-posts" className="mt-20 flex flex-col gap-5">
      <h2 id="featured-posts">
        {isArticlePage ? "Similar blogs" : "Read blogs"}
      </h2>

      <Intro isArticlePage={isArticlePage} />

      <ul role="list" className="flex flex-col">
        {featured.map(({ node }, index) => (
          <PostItem key={node.slug} node={node} index={index} />
        ))}
      </ul>

      <div>
        <Link
          href="/blog"
          className="button-base rounded-sm bg-accent px-4 text-accent-contrast uppercase tracking-wide hover:opacity-90"
        >
          Read all blogs
        </Link>
      </div>
    </section>
  );
}
