import { useState } from "react";
import useSWR from "swr";
import Button from "./Button";

const fetcher = (url) => fetch(url).then((response) => response.json());

const STATUS_MESSAGES = {
  idle: "",
  loading: "Subscribing…",
  success: "Subscribed! Thanks for joining.",
  error: "Something went wrong. Please try again.",
};

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");

  const { data } = useSWR("/api/subscribers", fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  const subscriberCount =
    typeof data?.total_items === "number" ? data.total_items : null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (status === "loading") return;

    setStatus("loading");

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) throw new Error("Subscription failed");

      setStatus("success");
      setEmail("");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  };

  return (
    <section
      aria-labelledby="newsletter-title"
      className="card mt-20 px-5 py-8 md:px-10"
    >
      <div className="flex flex-col gap-5">
        <h2 id="newsletter-title" className="text-section font-bold">
          <span className="text-accent">Stay</span> ahead of everyone<span className="text-accent">!</span>
        </h2>
        <p className="max-w-[65ch] text-muted">
          Subscribe to receive timely email notifications for my latest blog
          posts. Be the first to access valuable content as soon as it is
          published.
        </p>

        <form
          className="flex flex-col gap-4"
          onSubmit={handleSubmit}
          aria-labelledby="newsletter-title"
        >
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
                onChange={(event) => setEmail(event.target.value)}
                placeholder="john@example.com"
                autoComplete="email"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="send"
                required
                data-error="newsletter-email-error"
              />
              <Button type="submit" highEmphasis loading={status === "loading"}>
                Subscribe
              </Button>
            </div>
            <p id="newsletter-email-error" className="field-error">
              Enter a valid email address, for example john@example.com.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p role="status" className="text-sm text-muted">
              {STATUS_MESSAGES[status]}
            </p>
            {subscriberCount !== null && (
              <p className="text-sm text-muted">
                {subscriberCount > 0
                  ? `${subscriberCount} subscribers`
                  : "No subscribers yet"}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
