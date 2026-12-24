import { useCallback, useEffect, useState } from "react";
import { subscribersFrom } from "../lib/subscribers";
import type { Subscriber } from "../types/domain";

interface SubscribersState {
  members: Subscriber[];
  loading: boolean;
  error: string;
}

/**
 * Loads the newsletter subscriber list for the admin dashboard.
 *
 * Ownership is *not* decided here. The dashboard passes `enabled` once the
 * server has already confirmed the session in `getServerSideProps`, and
 * `/api/subscribers` verifies the owner session again on its side — this hook
 * only fetches, and reports the difference between "not allowed" and "broken".
 */
export default function useSubscribers(enabled: boolean): SubscribersState {
  const [members, setMembers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);

    try {
      const response = await fetch("/api/subscribers", { method: "GET" });

      if (response.status === 401) {
        setMembers([]);
        setError("Your session has expired. Please sign in again.");
        return;
      }

      if (!response.ok) throw new Error(`Request failed (${response.status})`);

      const payload: unknown = await response.json();
      setMembers(subscribersFrom(payload));
      setError("");
    } catch (loadError) {
      console.error(loadError);
      setError("Subscribers could not be loaded right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) void load();
  }, [enabled, load]);

  return { members, loading, error };
}
