/**
 * Shared plumbing for the JSON API routes.
 *
 * Every route used to repeat the same method guard and error shape by hand,
 * which is both duplication and a chance for the routes to drift apart.
 */

/** Rejects anything but `method`, replying 405 with a matching `Allow` header. */
export const allowMethod = (req, res, method) => {
  if (req.method === method) return true;

  res.setHeader("Allow", method);
  res.status(405).json({ error: "Method not allowed" });
  return false;
};

const errorDetail = (error) =>
  error?.response?.body?.detail ?? error?.message ?? String(error);

/** Logs a route failure once, in a consistent format. */
export const reportError = (scope, error) =>
  console.error(`${scope}: ${errorDetail(error)}`);

/** `detail` is the (possibly structured) message from an upstream API. */
export const errorDetailOf = errorDetail;
