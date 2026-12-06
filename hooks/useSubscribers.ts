import { useCallback, useEffect, useState } from "react";
import { subscribersFrom } from "../lib/subscribers";
import type { Subscriber } from "../types/domain";

interface SubscribersState {
  members: Subscriber[];
  error: string;
}

/**
 * Loads the newsletter subscriber list for the dashboard, but only once the
 * viewer is confirmed to be the owner.
 */
export default function useSubscribers(isOwner: boolean): SubscribersState {
  const [members, setMembers] = useState<Subscriber[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch("/api/subscribers", { method: "GET" });
      if (!response.ok) throw new Error("Request failed");

      const payload: unknown = await response.json();
      setMembers(subscribersFrom(payload));
      setError("");
    } catch (loadError) {
      console.error(loadError);
      setError("Subscribers could not be loaded right now.");
    }
  }, []);

  useEffect(() => {
    if (isOwner) void load();
  }, [isOwner, load]);

  return { members, error };
}
