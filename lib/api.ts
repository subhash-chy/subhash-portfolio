/**
 * Shared plumbing for the JSON API routes.
 *
 * Every route used to repeat the same method guard and error shape by hand,
 * which is both duplication and a chance for the routes to drift apart.
 */
import type { NextApiRequest, NextApiResponse } from "next";

/** Rejects anything but `method`, replying 405 with a matching `Allow` header. */
export const allowMethod = (
  req: NextApiRequest,
  res: NextApiResponse,
  method: string
): boolean => {
  if (req.method === method) return true;

  res.setHeader("Allow", method);
  res.status(405).json({ error: "Method not allowed" });
  return false;
};

/**
 * The upstream error detail Mailchimp nests inside a rejected request.
 *
 * Read through `Reflect` because the thrown value is `unknown`: an `Error`
 * satisfies this shape directly, and a plain object is read by key.
 */
const nestedDetail = (error: object): unknown => {
  const response: unknown = Reflect.get(error, "response");
  if (typeof response === "object" && response !== null) {
    const body: unknown = Reflect.get(response, "body");
    if (typeof body === "object" && body !== null) {
      const detail: unknown = Reflect.get(body, "detail");
      if (detail !== undefined) return detail;
    }
  }

  const message: unknown = Reflect.get(error, "message");
  return message === undefined ? undefined : message;
};

const errorDetail = (error: unknown): unknown => {
  if (typeof error === "object" && error !== null) {
    const detail = nestedDetail(error);
    if (detail !== undefined) return detail;
  }
  return String(error);
};

/** Logs a route failure once, in a consistent format. */
export const reportError = (scope: string, error: unknown): void =>
  console.error(`${scope}: ${String(errorDetail(error))}`);

/** `detail` is the (possibly structured) message from an upstream API. */
export const errorDetailOf = errorDetail;
