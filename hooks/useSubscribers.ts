import { useCallback, useEffect, useState } from "react";
import type { Subscriber } from "../types/domain";

/** Accepts only the fields the table renders, so a bad payload cannot crash it. */
const isSubscriber = (value: unknown): value is Subscriber =>
  typeof value === "object" &&
  value !== null &&
  typeof Reflect.get(value, "email_address") === "string" &&
  typeof Reflect.get(value, "id") === "string";

const membersOf = (payload: unknown): Subscriber[] => {
  if (typeof payload !== "object" || payload === null) return [];

  const members: unknown = Reflect.get(payload, "members");
  return Array.isArray(members) ? members.filter(isSubscriber) : [];
};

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

      setMembers(membersOf(await response.json()));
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
