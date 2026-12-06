import useSWR, { type KeyedMutator } from "swr";
import { toSessionUser, type SessionUser } from "../lib/session";

const fetcher = async (route: string): Promise<SessionUser> => {
  const response = await fetch(route);

  if (!response.ok) {
    if (response.status === 401) return null;
    throw new Error(`Request failed with status ${response.status}`);
  }

  return toSessionUser(await response.json());
};

interface AuthState {
  user: SessionUser | undefined;
  loading: boolean;
  error: unknown;
  mutate: KeyedMutator<SessionUser>;
}

export default function useAuth(): AuthState {
  // Both type arguments are required: SWR defaults `Error` to `any`, which
  // would leak into this hook's result. `unknown` keeps it honest — the value
  // is only ever tested for truthiness here.
  const { data: user, error, mutate } = useSWR<SessionUser, unknown>(
    "/api/admin-user",
    fetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );

  return {
    user,
    loading: user === undefined && !error,
    error,
    mutate,
  };
}
