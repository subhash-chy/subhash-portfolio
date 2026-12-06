import { MDXRemote, type MDXRemoteSerializeResult } from "next-mdx-remote";
import { serialize } from "next-mdx-remote/serialize";
import type { GetStaticPaths, GetStaticProps } from "next";
import matter from "gray-matter";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrism from "rehype-prism-plus";
import type { PluggableList } from "unified";

import { FeaturedPosts, Header, MDXComponents } from "../../components";
import { Layout } from "../../layouts";
import { getPostDetails, getPosts } from "../../data/blog/blog_data";
import { formatDate } from "../../lib/date";
import type { Post, PostEdge } from "../../types/domain";
import rehypeCodeTitle from "../../lib/rehype-code-title";
import remarkCodeTitle from "../../lib/remark-code-title";

const COUNTABLE_CHARACTER = /\S/;
const WORDS_PER_MINUTE = 200;

const getReadingTime = (markdown = ""): number => {
  const words = markdown.split(/\s+/).filter((word) => COUNTABLE_CHARACTER.test(word));
  return Math.max(1, Math.ceil(words.length / WORDS_PER_MINUTE));
};

const headingLinkProperties = {
  className: ["heading-hook"],
  "aria-hidden": "true",
  tabIndex: -1,
};

// Annotated as `PluggableList` so the `[plugin, options]` pairs are checked as
// unified's tuples rather than widened to arrays.
const REMARK_PLUGINS: PluggableList = [remarkCodeTitle];
const REHYPE_PLUGINS: PluggableList = [
  rehypeCodeTitle,
  [rehypePrism, { ignoreMissing: true }],
  rehypeSlug,
  [rehypeAutolinkHeadings, { properties: headingLinkProperties }],
];

const MDX_OPTIONS = {
  mdxOptions: {
    remarkPlugins: REMARK_PLUGINS,
    rehypePlugins: REHYPE_PLUGINS,
  },
};

/** Front matter is free-form YAML, so each key keeps an untyped shape. */
type FrontMatter = Record<string, string | undefined>;

interface BlogDetailsSource {
  frontMatter: FrontMatter;
  mdxSource: MDXRemoteSerializeResult;
}

interface BlogDetailsProps {
  post: Post;
  source: BlogDetailsSource;
  posts: PostEdge[];
}

const slugList = (posts: PostEdge[]): Array<{ params: { slug: string } }> =>
  posts
    .map(({ node }) => node?.slug)
    .filter((slug): slug is string => Boolean(slug))
    .map((slug) => ({ params: { slug } }));

export default function BlogDetails({ post, source, posts }: BlogDetailsProps) {
  const { frontMatter, mdxSource } = source;
  const publishedDate = post.publishedAt ?? post.createdAt;

  return (
    <Layout
      title={`${post.title} — Subhash Chaudhary`}
      description={post.metaDescription ?? frontMatter.description ?? undefined}
      date={publishedDate}
      type="article"
    >
      <article>
        <Header
          title={post.title}
          author={post.author?.author ?? undefined}
          authorPhoto={post.author?.photo?.url ?? undefined}
          readTime={getReadingTime(post.markdown ?? "")}
          postCreatedDate={formatDate(publishedDate)}
        />

        <div className="shell py-20">
          <div className="article-body">
            <MDXRemote {...mdxSource} components={MDXComponents} />
          </div>

          <FeaturedPosts posts={posts} />
        </div>
      </article>
    </Layout>
  );
}

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getPosts();

  return {
    paths: slugList(posts),
    fallback: "blocking",
  };
};

export const getStaticProps: GetStaticProps<BlogDetailsProps> = async ({ params }) => {
  const slug = String(params?.slug ?? "");
  const post = await getPostDetails(slug);

  // A missing or empty post should be a real 404, not a blank page.
  if (!post?.markdown) {
    return { notFound: true, revalidate: 60 };
  }

  const { content, data: frontMatter } = matter(post.markdown);

  const [mdxSource, posts] = await Promise.all([
    // A single post with unusual MDX should 404 (and retry later) rather than
    // fail the whole deploy, which is what an uncaught serialize error does.
    serialize(content, { scope: frontMatter, ...MDX_OPTIONS }).catch((error) => {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[blog] Could not compile "${slug}": ${reason}`);
      return null;
    }),
    getPosts(),
  ]);

  if (!mdxSource) {
    return { notFound: true, revalidate: 60 };
  }

  return {
    props: {
      post,
      posts,
      source: { frontMatter, mdxSource },
    },
    revalidate: 3600,
  };
}
