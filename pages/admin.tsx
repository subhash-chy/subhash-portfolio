import { AdminLoginForm, Header } from "../components";
import { Layout } from "../layouts";
import type { GetServerSideProps } from "next";
import { readOwnerSession } from "../lib/admin-auth";

export const getServerSideProps: GetServerSideProps = async ({ req }) => {
  // `redirect` is the supported way to bounce a request from getServerSideProps
  // (writing headers to `res` directly leaves Next.js with a half-finished response).
  //
  // The session is verified rather than merely detected: a stale or forged
  // cookie used to bounce the visitor to a dashboard that then rejected them.
  if (await readOwnerSession(req)) {
    return { redirect: { destination: "/admin-dashboard", permanent: false } };
  }

  return { props: {} };
};

export default function Admin() {
  return (
    <Layout title="Admin login — Subhash Chaudhary" description="Administrator sign-in.">
      <Header
        title="Admin login"
        paragraphs="This page is only for the website owner. If you are not the website owner, this page is of no use — go back to the home page and explore other pages!"
        button={{ title: "Back to home", href: "/", highEmphasis: true }}
      />

      <div className="shell py-20">
        <AdminLoginForm />
      </div>
    </Layout>
  );
}
