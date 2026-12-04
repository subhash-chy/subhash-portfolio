import { MDXRemote } from "next-mdx-remote";
import { serialize } from "next-mdx-remote/serialize";
import matter from "gray-matter";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrism from "rehype-prism-plus";

import { FeaturedPosts, Header, MDXComponents } from "../../components";
import { Layout } from "../../layouts";
import { getPostDetails, getPosts } from "../../data/blog/blog_data";
import { formatDate } from "../../lib/date";
import rehypeCodeTitle from "../../lib/rehype-code-title";
import remarkCodeTitle from "../../lib/remark-code-title";

const COUNTABLE_CHARACTER = /\S/;

const getReadingTime = (markdown = "") => {
  const words = markdown.split(/\s+/).filter((word) => COUNTABLE_CHARACTER.test(word));
  return Math.max(1, Math.ceil(words.length / 200));
};

export default function BlogDetails({ post, source, posts }) {
  const { frontMatter, mdxSource } = source;
  const publishedDate = post.publishedAt ?? post.createdAt;

  return (
    <Layout
      title={`${post.title} — Subhash Chaudhary`}
      description={post.metaDescription ?? frontMatter.description}
      date={publishedDate}
      type="article"
    >
      <article>
        <Header
          title={post.title}
          author={post.author?.author}
          authorPhoto={post.author?.photo?.url}
          readTime={getReadingTime(post.markdown)}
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

export async function getStaticPaths() {
  const posts = await getPosts();

  return {
    paths: posts
      .map(({ node }) => node?.slug)
      .filter(Boolean)
      .map((slug) => ({ params: { slug } })),
    fallback: "blocking",
  };
}

export async function getStaticProps({ params }) {
  const post = await getPostDetails(params.slug);

  // A missing or empty post should be a real 404, not a blank page.
  if (!post?.markdown) {
    return { notFound: true, revalidate: 60 };
  }

  const { content, data: frontMatter } = matter(post.markdown);

  const [mdxSource, posts] = await Promise.all([
    // A single post with unusual MDX should 404 (and retry later) rather than
    // fail the whole deploy, which is what an uncaught serialize error does.
    serialize(content, {
      scope: frontMatter,
      mdxOptions: {
        remarkPlugins: [remarkCodeTitle],
        rehypePlugins: [
          rehypeCodeTitle,
          [rehypePrism, { ignoreMissing: true }],
          rehypeSlug,
          [
            rehypeAutolinkHeadings,
            {
              properties: {
                className: ["heading-hook"],
                "aria-hidden": "true",
                tabIndex: -1,
              },
            },
          ],
        ],
      },
    }).catch((error) => {
      console.warn(
        `[blog] Could not compile "${params.slug}": ${error.message}`
      );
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
