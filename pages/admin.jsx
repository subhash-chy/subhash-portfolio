import { useRef, useState } from "react";
import { useRouter } from "next/router";
import { Button, Header } from "../components";
import { Layout } from "../layouts";
import { getAuthToken } from "../lib/cookie";

const MAGIC_PUBLIC_KEY = process.env.NEXT_PUBLIC_MAGIC_PUB_KEY;

export async function getServerSideProps({ req }) {
  // `redirect` is the supported way to bounce a request from getServerSideProps
  // (writing headers to `res` directly leaves Next.js with a half-finished response).
  if (getAuthToken(req.cookies)) {
    return { redirect: { destination: "/admin-dashboard", permanent: false } };
  }

  return { props: {} };
}

export default function Admin() {
  const emailRef = useRef(null);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loginAdmin = async (event) => {
    event.preventDefault();
    setError("");

    if (!MAGIC_PUBLIC_KEY) {
      setError(
        "Admin login is not configured on this deployment (missing NEXT_PUBLIC_MAGIC_PUB_KEY)."
      );
      return;
    }

    setLoading(true);

    try {
      // Loaded on demand: neither Magic nor its dependencies are needed by readers.
      const { Magic } = await import("magic-sdk");
      const did = await new Magic(MAGIC_PUBLIC_KEY).auth.loginWithMagicLink({
        email: emailRef.current.value,
      });

      const authRequest = await fetch("/api/admin-login", {
        method: "POST",
        headers: { Authorization: `Bearer ${did}` },
      });

      if (!authRequest.ok) throw new Error("Could not start a session");

      await router.push("/admin-dashboard");
    } catch (loginError) {
      console.error(loginError);
      setError("Login failed. Please check your email address and try again.");
      setLoading(false);
    }
  };

  return (
    <Layout
      title="Admin login — Subhash Chaudhary"
      description="Administrator sign-in."
    >
      <Header
        title="Admin login"
        paragraphs="This page is only for the website owner. If you are not the website owner, this page is of no use — go back to the home page and explore other pages!"
        button={{
          title: "Back to home",
          href: "/",
          highEmphasis: true,
        }}
      />

      <div className="shell py-20">
        <section aria-labelledby="admin-login-title" className="flex max-w-xl flex-col gap-6">
          <h2 id="admin-login-title">Sign in</h2>

          <form
            className="flex flex-col gap-8"
            onSubmit={loginAdmin}
            aria-labelledby="admin-login-title"
          >
            <div className="field flex flex-col gap-2">
              <label htmlFor="admin-email" className="font-medium">
                Admin email
              </label>
              <input
                id="admin-email"
                ref={emailRef}
                className="field-input"
                type="email"
                name="email"
                placeholder="you@example.com"
                autoComplete="email"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                required
                data-error="admin-email-error"
              />
              <p id="admin-email-error" className="field-error">
                Enter the email address linked to the admin account.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                type="submit"
                highEmphasis
                loading={loading}
                className="self-start"
              >
                Log in
              </Button>

              <p role="status" className={error ? "text-danger" : "sr-only"}>
                {error || (loading ? "Sending a magic link…" : "")}
              </p>
            </div>
          </form>
        </section>
      </div>
    </Layout>
  );
}
