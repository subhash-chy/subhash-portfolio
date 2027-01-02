import { useState, type ChangeEvent, type SubmitEvent } from "react";
import useSWR from "swr";
import Button from "./Button";
import { totalItemsFrom } from "../lib/subscribers";

type Status = "idle" | "loading" | "success" | "error";

const STATUS_MESSAGES: Record<Status, string> = {
  idle: "",
  loading: "Subscribing…",
  success: "Subscribed! Thanks for joining.",
  error: "Something went wrong. Please try again.",
};

interface SubscribeResult {
  status: "success" | "error";
  /** The API's own message (rate limit, not configured, …) when it has one. */
  detail: string;
}

/** Reads one string field from an unverified JSON payload. */
const errorFrom = (payload: unknown): string => {
  if (typeof payload !== "object" || payload === null) return "";
  const error: unknown = Reflect.get(payload, "error");
  return typeof error === "string" ? error : "";
};

/** Subscribe the given address; resolves to "success" or "error" + detail. */
const subscribe = async (email: string): Promise<SubscribeResult> => {
  try {
    const response = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const payload: unknown = await response.json().catch(() => undefined);
    const detail = errorFrom(payload);

    // A 200 without an `error` field is the only true success; the API also
    // uses 200 + `error` for "newsletter not configured".
    if (response.ok && detail.length === 0) return { status: "success", detail: "" };

    return {
      status: "error",
      detail: detail.length > 0 ? detail : STATUS_MESSAGES.error,
    };
  } catch (error) {
    console.error(error);
    return { status: "error", detail: STATUS_MESSAGES.error };
  }
};

function useSubscribe() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [detail, setDetail] = useState("");

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (status === "loading") return;

    setStatus("loading");
    setDetail("");
    const result = await subscribe(email);
    setStatus(result.status);
    setDetail(result.detail);

    if (result.status === "success") setEmail("");
  };

  return { email, setEmail, status, detail, handleSubmit };
}

function useSubscriberCount() {
  const countFetcher = async (url: string): Promise<number | null> => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    return totalItemsFrom(await response.json());
  };

  const { data } = useSWR("/api/subscribers/count", countFetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  return data ?? null;
}

const SubscriberCount = ({ count }: { count: number | null }) => {
  if (count === null) return null;

  return (
    <p className="text-sm text-muted">
      {count > 0 ? `${count} subscribers` : "No subscribers yet"}
    </p>
  );
};

interface EmailFieldProps {
  email: string;
  onChange: (value: string) => void;
  loading: boolean;
}

const EmailField = ({ email, onChange, loading }: EmailFieldProps) => (
  <div className="field flex flex-col gap-2">
    <label htmlFor="newsletter-email" className="font-medium">
      Email address
    </label>
    <div className="flex flex-col gap-3 sm:flex-row">
      <input
        id="newsletter-email"
        className="field-input sm:max-w-sm"
        type="email"
        name="email"
        value={email}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        placeholder="john@example.com"
        autoComplete="email"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="send"
        required
        data-error="newsletter-email-error"
      />
      <Button type="submit" highEmphasis loading={loading}>
        Subscribe
      </Button>
    </div>
    <p id="newsletter-email-error" className="field-error">
      Enter a valid email address, for example john@example.com.
    </p>
  </div>
);

export default function Newsletter() {
  const { email, setEmail, status, detail, handleSubmit } = useSubscribe();
  const subscriberCount = useSubscriberCount();

  return (
    <section aria-labelledby="newsletter-title" className="card mt-20 px-5 py-8 md:px-10">
      <div className="flex flex-col gap-5">
        <h2 id="newsletter-title" className="text-section font-bold">
          <span className="text-accent">Stay</span> ahead of everyone
          <span className="text-accent">!</span>
        </h2>
        <p className="max-w-[65ch] text-muted">
          Subscribe to receive timely email notifications for my latest blog posts. Be
          the first to access valuable content as soon as it is published.
        </p>

        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => void handleSubmit(event)}
          aria-labelledby="newsletter-title"
        >
          <EmailField
            email={email}
            onChange={setEmail}
            loading={status === "loading"}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p role="status" className="text-sm text-muted">
              {status === "error" && detail.length > 0 ? detail : STATUS_MESSAGES[status]}
            </p>
            <SubscriberCount count={subscriberCount} />
          </div>
        </form>
      </div>
    </section>
  );
}
