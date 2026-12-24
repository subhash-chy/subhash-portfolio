import { useState, type ChangeEvent, type SubmitEvent } from "react";
import useSWR from "swr";
import Button from "./Button";
import type { SubscriberCountResponse } from "../pages/api/subscriber-count";

const UNAVAILABLE: SubscriberCountResponse = { total_items: 0, available: false };

const fetcher = async (url: string): Promise<SubscriberCountResponse> => {
  const response = await fetch(url);
  const payload: unknown = await response.json().catch(() => null);

  if (typeof payload !== "object" || payload === null) return UNAVAILABLE;

  const total: unknown = Reflect.get(payload, "total_items");
  const available: unknown = Reflect.get(payload, "available");

  return {
    total_items: typeof total === "number" ? total : 0,
    available: available === true,
  };
};

type Status = "idle" | "loading" | "success" | "error";

const STATUS_MESSAGES: Record<Status, string> = {
  idle: "",
  loading: "Subscribing…",
  success: "Subscribed! Thanks for joining.",
  error: "Something went wrong. Please try again.",
};

interface SubscribeOutcome {
  status: Status;
  message?: string;
}

/**
 * Subscribe the given address, reporting what the server actually said.
 *
 * The response body is read, not just the status code: `/api/subscribe` used to
 * answer `200 { error: "Newsletter is not configured right now." }` on a
 * deployment without Mailchimp, and treating any 2xx as success meant the form
 * told visitors they were subscribed while silently discarding their address.
 */
const subscribe = async (email: string): Promise<SubscribeOutcome> => {
  try {
    const response = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const payload: unknown = await response.json().catch(() => null);
    const read = (key: string): string | undefined => {
      if (typeof payload !== "object" || payload === null) return undefined;
      const value: unknown = Reflect.get(payload, key);
      return typeof value === "string" && value ? value : undefined;
    };

    const serverError = read("error");

    if (!response.ok || serverError) {
      return { status: "error", message: serverError };
    }

    return { status: "success", message: read("message") };
  } catch (error) {
    console.error(error);
    return { status: "error" };
  }
};

function useSubscribe() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (status === "loading") return;

    setStatus("loading");
    setMessage("");

    const result = await subscribe(email);
    setStatus(result.status);
    setMessage(result.message ?? "");

    if (result.status === "success") setEmail("");
  };

  return { email, setEmail, status, message, handleSubmit };
}

/**
 * The public count comes from its own route, which exposes nothing else.
 *
 * `null` means "not known" — Mailchimp unconfigured, unreachable, or the request
 * still in flight — and nothing is rendered. A real `0` is shown as such.
 */
function useSubscriberCount(): number | null {
  const { data } = useSWR("/api/subscriber-count", fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  if (!data?.available) return null;

  return data.total_items;
}

const SubscriberCount = ({ count }: { count: number | null }) => {
  if (count === null) return null;

  return (
    <p className="text-sm text-muted">
      {count === 0
        ? "No subscribers yet"
        : count === 1
          ? "1 subscriber"
          : `${count} subscribers`}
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
  const { email, setEmail, status, message, handleSubmit } = useSubscribe();
  const subscriberCount = useSubscriberCount();

  // The server's own wording wins (e.g. "You are already subscribed."), with
  // the local copy as the fallback for each state.
  const statusText = message || STATUS_MESSAGES[status];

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
            <p
              role="status"
              className={`text-sm ${status === "error" ? "text-danger" : "text-muted"}`}
            >
              {statusText}
            </p>
            <SubscriberCount count={subscriberCount} />
          </div>
        </form>
      </div>
    </section>
  );
}
