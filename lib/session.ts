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

export type { SessionUser };
