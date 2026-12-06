import useSWR, { type KeyedMutator } from "swr";
import type { MagicUserMetadata } from "@magic-sdk/admin";

/** The session user shape the API returns, or null when signed out. */
type SessionUser = Pick<
  MagicUserMetadata,
  "issuer" | "email" | "publicAddress"
> | null;

/** Keeps only the fields `SessionUser` declares; unknown keys are dropped. */
const toSessionUser = (payload: unknown): SessionUser => {
  if (typeof payload !== "object" || payload === null) return null;

  const email: unknown = Reflect.get(payload, "email");
  if (typeof email !== "string") return null;

  const issuer: unknown = Reflect.get(payload, "issuer");
  const publicAddress: unknown = Reflect.get(payload, "publicAddress");

  return {
    email,
    issuer: typeof issuer === "string" ? issuer : null,
    publicAddress:
      typeof publicAddress === "string" ? publicAddress : null,
  };
};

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
  const { data: user, error, mutate } = useSWR<SessionUser>(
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
