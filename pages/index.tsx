import { Button, FeaturedPosts, Header, Newsletter } from "../components";
import { Layout } from "../layouts";
import type { GetStaticProps } from "next";
import { getPosts } from "../data/blog/blog_data";
import type { PostEdge } from "../types/domain";

interface HomeProps {
  posts: PostEdge[];
}

export default function Home({ posts }: HomeProps) {
  return (
    <Layout>
      <Header
        image
        variant="hero"
        title="Subhash Chaudhary."
        subtitle="Front-End Developer (ReactJS)"
      />

      <div className="shell pb-5 pt-20">
        <section aria-labelledby="intro-title" className="flex flex-col gap-5">
          <h2 id="intro-title">Front-end developer &amp; blogger</h2>
          <p className="max-w-[65ch] text-muted">
            Unleash the power of design and code on my personal platform. I&apos;m
            Subhash Chaudhary, a front-end developer sharing insights, trends, and
            my portfolio. Dive into the dynamic intersection of creativity and
            technology — where every line of code tells a story. Let&apos;s build
            the web of tomorrow together.
          </p>
          <div>
            <Button href="/about">Know more</Button>
          </div>
        </section>

        <FeaturedPosts posts={posts} />
      </div>

      <div className="shell pb-20">
        <Newsletter />
      </div>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps<HomeProps> = async () => {
  const posts = await getPosts();

  return {
    props: { posts },
    revalidate: 3600,
  };
};
