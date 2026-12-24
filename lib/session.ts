import type { MagicUserMetadata } from "@magic-sdk/admin";

/**
 * The session a signed-in admin has, and the narrowing that produces it.
 *
 * The payload arrives from outside the type system twice over: `/api/admin-user`
 * unseals an `any` from `Iron` and returns JSON, and the dashboard reads that
 * JSON through `fetch`. Both sides narrow with this module so the shape cannot
 * drift between them.
 */
type SessionUser = Pick<
  MagicUserMetadata,
  "issuer" | "email" | "publicAddress"
> | null;

/** Keeps only the fields a session exposes; unknown keys are dropped. */
export const toSessionUser = (payload: unknown): SessionUser => {
  if (typeof payload !== "object" || payload === null) return null;

  const email: unknown = Reflect.get(payload, "email");
  if (typeof email !== "string" || !email) return null;

  const issuer: unknown = Reflect.get(payload, "issuer");
  const publicAddress: unknown = Reflect.get(payload, "publicAddress");

  return {
    email,
    issuer: typeof issuer === "string" ? issuer : null,
    publicAddress: typeof publicAddress === "string" ? publicAddress : null,
  };
};

/** Trims and lower-cases an address so comparisons are not case-sensitive. */
export const normalizeEmail = (value: string | null | undefined): string =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

/**
 * Server-only allowlist of addresses allowed to hold an admin session.
 *
 * `OWNER_EMAIL` is deliberately *not* prefixed with `NEXT_PUBLIC_`: the owner
 * address used to be published in the client bundle, so anyone could read it and
 * attempt to sign in as the owner. Several comma-separated addresses are
 * supported; an empty result means "admin login is closed", never "everyone".
 */
export const ownerEmails = (
  raw: string | undefined = process.env.OWNER_EMAIL
): string[] =>
  (raw ?? "")
    .split(",")
    .map(normalizeEmail)
    .filter(Boolean);

/** True when `email` belongs to the configured owner allowlist. */
export const isOwnerEmail = (
  email: string | null | undefined,
  allowlist: readonly string[] = ownerEmails()
): boolean => {
  const candidate = normalizeEmail(email);
  return Boolean(candidate) && allowlist.includes(candidate);
};

export type { SessionUser };
