import { useCallback, useEffect, useState } from "react";

/**
 * Loads the newsletter subscriber list for the dashboard, but only once the
 * viewer is confirmed to be the owner.
 */
export default function useSubscribers(isOwner) {
  const [members, setMembers] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/subscribers", { method: "GET" });
      if (!response.ok) throw new Error("Request failed");

      const data = await response.json();
      setMembers(data.members ?? []);
      setError("");
    } catch (loadError) {
      console.error(loadError);
      setError("Subscribers could not be loaded right now.");
    }
  }, []);

  useEffect(() => {
    if (isOwner) load();
  }, [isOwner, load]);

  return { members, error };
}
