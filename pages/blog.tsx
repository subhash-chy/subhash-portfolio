import { useDeferredValue, useMemo, useState } from "react";
import type { GetStaticProps } from "next";
import Link from "next/link";
import { Header } from "../components";
import { Layout } from "../layouts";
import { getPosts } from "../data/blog/blog_data";
import type { PostEdge, PostNode } from "../types/domain";
import { formatDate, toIsoString } from "../lib/date";

/** Epoch milliseconds for a CMS date, or 0 when it cannot be parsed. */
const timeOf = (value: string | null | undefined): number => {
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(time) ? 0 : time;
};

/**
 * Newest first. `getPosts` already drops malformed edges, but an unparseable
 * date here must still sort to the end rather than poison the comparison with
 * `NaN`, which would leave the list in an arbitrary order.
 */
const byNewestFirst = (a: PostEdge, b: PostEdge): number =>
  timeOf(b.node.createdAt) - timeOf(a.node.createdAt);

const matchesQuery = (node: PostNode, query: string): boolean =>
  `${node.title ?? ""} ${node.metaDescription ?? ""}`.toLowerCase().includes(query);

const PostCard = ({ node }: { node: PostNode }) => {
  const iso = toIsoString(node.createdAt);

  return (
    <li>
      <Link
        href={`/blog/${node.slug}`}
        className="card flex flex-col gap-2 p-4 transition-all sm:p-8 hover:scale-[1.01]"
      >
        <p className="text-xs italic text-muted">
          {/* `dateTime` keeps the date machine-readable; the visible text is
              formatted for readers. */}
          {iso ? (
            <time dateTime={iso}>{formatDate(node.createdAt)}</time>
          ) : (
            formatDate(node.createdAt)
          )}
        </p>
        <h3 className="text-base md:text-xl font-semibold text-ink">{node.title}</h3>
        {node.metaDescription && <p className="text-muted text-sm hidden md:block">{node.metaDescription}</p>}
      </Link>
    </li>
  );
};

const EmptyState = ({
  total,
  query,
}: {
  total: number;
  query: string;
}) => (
  <p className="text-muted">
    {total === 0
      ? "No posts are available right now. Please check back soon."
      : `No posts match “${query}”. Try a different search.`}
  </p>
);

interface BlogProps {
  posts: PostEdge[];
}

export default function Blog({ posts = [] }: BlogProps) {
  const [searchTerm, setSearchTerm] = useState("");
  // Keeps typing responsive while the (possibly long) list re-filters.
  const deferredSearchTerm = useDeferredValue(searchTerm);

  const sortedPosts = useMemo(
    () => [...posts].sort(byNewestFirst),
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const query = deferredSearchTerm.trim().toLowerCase();
    if (!query) return sortedPosts;

    return sortedPosts.filter(({ node }) => matchesQuery(node, query));
  }, [sortedPosts, deferredSearchTerm]);

  return (
    <Layout
      title="Blog — Subhash Chaudhary"
      description="Want to know advanced topics on front-end development? You are in the right place. You can find different blogs covering advanced topics on front-end development."
    >
      <Header
        title="Blogs"
        paragraphs="Explore a diverse array of programming-related topics through my collection of blogs. Delve into the intricacies of front-end development, discover insights on UI design, and navigate the ever-evolving landscape of technology."
        searchbar={{ placeholder: "Search blogs…" }}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
      />

      <div className="shell flex flex-col gap-10 py-20">
        <div className="flex flex-col gap-2">
          <h2>All blog posts</h2>
          <p role="status" className="text-sm text-muted">
            {filteredPosts.length} of {sortedPosts.length} posts
          </p>
        </div>

        {filteredPosts.length > 0 ? (
          <ul role="list" className="flex flex-col gap-3">
            {filteredPosts.map(({ node }) => (
              <PostCard key={node.slug} node={node} />
            ))}
          </ul>
        ) : (
          <EmptyState total={sortedPosts.length} query={deferredSearchTerm} />
        )}
      </div>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps<BlogProps> = async () => {
  const posts = await getPosts();

  return {
    props: { posts },
    revalidate: 600,
  };
};
