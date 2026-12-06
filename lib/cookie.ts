import { serialize, type CookieSerializeOptions } from "cookie";
import type { NextApiResponse } from "next";

const TOKEN_NAME = "api_admin_token";
const MAX_AGE = 60 * 60 * 8;

const createCookie = (
  name: string,
  data: string,
  options: CookieSerializeOptions = {}
): string =>
  serialize(name, data, {
    maxAge: MAX_AGE,
    expires: new Date(Date.now() + MAX_AGE * 1000),
    secure: process.env.NODE_ENV === "production",
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    ...options,
  });

export const setTokenCookie = (res: NextApiResponse, token: string): void => {
  res.setHeader("Set-Cookie", [
    createCookie(TOKEN_NAME, token),
    createCookie("authenticated", "true", { httpOnly: false }),
  ]);
};

/** Cookies as Next.js exposes them on `req.cookies`. */
type RequestCookies = Partial<Record<string, string>>;

export const getAuthToken = (cookies: RequestCookies = {}): string | undefined =>
  cookies[TOKEN_NAME];
