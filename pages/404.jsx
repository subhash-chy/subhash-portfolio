import { Header } from "../components";
import { Layout } from "../layouts";

export default function NotFound() {
  return (
    <Layout
      title="Page not found — Subhash Chaudhary"
      description="The page you were looking for could not be found."
    >
      <Header
        title="Oops! The page you requested cannot be found (404)"
        paragraphs="I think you found a link that used to exist. You are on this page because that link has been removed completely, moved to another link, or never existed."
        button={{
          title: "Back to home",
          href: "/",
          highEmphasis: true,
        }}
      />
    </Layout>
  );
}
