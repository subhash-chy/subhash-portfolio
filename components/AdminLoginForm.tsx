import { useRef, useState, type SubmitEvent, type RefObject } from "react";
import { useRouter } from "next/router";
import Button from "./Button";
import Field from "./Field";

const MAGIC_PUBLIC_KEY = process.env.NEXT_PUBLIC_MAGIC_PUB_KEY;

const NOT_CONFIGURED =
  "Admin login is not configured on this deployment (missing NEXT_PUBLIC_MAGIC_PUB_KEY).";

const LOGIN_FAILED = "Login failed. Please check your email address and try again.";

/** Exchanges a Magic DID for the encrypted session cookie. */
const startSession = async (did: string): Promise<void> => {
  const response = await fetch("/api/admin-login", {
    method: "POST",
    headers: { Authorization: `Bearer ${did}` },
  });

  if (!response.ok) throw new Error("Could not start a session");
};

/** Magic link sign-in, then the session cookie, then the dashboard. */
const signIn = async (
  email: string,
  apiKey: string,
  router: ReturnType<typeof useRouter>
): Promise<void> => {
  // Loaded on demand: neither Magic nor its dependencies are needed by readers.
  const { Magic } = await import("magic-sdk");
  const did = await new Magic(apiKey).auth.loginWithMagicLink({ email });

  await startSession(did);
  await router.push("/admin-dashboard");
};

/** Owns the sign-in request state (idle / loading / error) for the form. */
interface LoginFormState {
  loading: boolean;
  error: string;
  submit: (event: SubmitEvent<HTMLFormElement>, email: string) => Promise<void>;
}

const useLogin = (): LoginFormState => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (
    event: SubmitEvent<HTMLFormElement>,
    email: string
  ): Promise<void> => {
    event.preventDefault();
    setError("");

    if (!MAGIC_PUBLIC_KEY) {
      setError(NOT_CONFIGURED);
      return;
    }

    setLoading(true);

    try {
      await signIn(email, MAGIC_PUBLIC_KEY, router);
    } catch (loginError) {
      console.error(loginError);
      setError(LOGIN_FAILED);
      setLoading(false);
    }
  };

  return { loading, error, submit };
};

interface LoginFieldsProps {
  emailRef: RefObject<HTMLInputElement | null>;
  loading: boolean;
  error: string;
}

const LoginFields = ({ emailRef, loading, error }: LoginFieldsProps) => (
  <>
    <Field
      id="admin-email"
      label="Admin email"
      error="Enter the email address linked to the admin account."
      ref={emailRef}
      type="email"
      name="email"
      placeholder="you@example.com"
      autoComplete="email"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint="go"
      required
    />

    <div className="flex flex-col gap-3">
      <Button type="submit" highEmphasis loading={loading} className="self-start">
        Log in
      </Button>

      <p role="status" className={error ? "text-danger" : "sr-only"}>
        {error || (loading ? "Sending a magic link…" : "")}
      </p>
    </div>
  </>
);

/** Passwordless admin sign-in (Magic link), redirecting on success. */
export default function AdminLoginForm() {
  const emailRef = useRef<HTMLInputElement>(null);
  const form = useLogin();

  return (
    <section aria-labelledby="admin-login-title" className="flex max-w-xl flex-col gap-6">
      <h2 id="admin-login-title">Sign in</h2>

      <form
        className="flex flex-col gap-8"
        onSubmit={(event) => void form.submit(event, emailRef.current?.value ?? "")}
        aria-labelledby="admin-login-title"
      >
        <LoginFields emailRef={emailRef} loading={form.loading} error={form.error} />
      </form>
    </section>
  );
}
