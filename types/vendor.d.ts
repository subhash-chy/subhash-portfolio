/**
 * Ambient declarations for dependencies whose packaging TypeScript cannot follow.
 *
 * Each entry below exists for a concrete, checkable reason — not to silence errors.
 */

/**
 * `magic-sdk` ships `dist/types/index.d.ts` and points `types` at it, but its
 * `exports` map declares no `types` condition, so under `moduleResolution:
 * bundler` TypeScript cannot associate the runtime entry with its declarations
 * ("Could not find a declaration file for module 'magic-sdk'").
 *
 * Only the pieces this app uses are declared, typed against the real API:
 * `new Magic(key)` then `.auth.loginWithMagicLink({ email })` resolving to a DID.
 */
declare module "magic-sdk" {
  export interface MagicAuth {
    loginWithMagicLink(config: { email: string; showUI?: boolean }): Promise<string>;
    logout(): Promise<boolean>;
    isLoggedIn(): Promise<boolean>;
  }

  export interface MagicInstance {
    auth: MagicAuth;
  }

  export const Magic: new (apiKey: string) => MagicInstance;
}
