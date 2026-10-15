/*
 * The backend's origin, shared by every transport in src/lib.
 *
 * Inlined at build time by Next.js. The site is a static export, so whatever
 * NEXT_PUBLIC_API_URL holds when `next build` runs is burned into the bundle
 * that ships: the deployed host has to set it as a *build* variable, and
 * changing it afterwards means rebuilding, not restarting.
 *
 * The fallback is the deployed backend rather than localhost, so a build with
 * nothing configured still reaches a real API instead of a port that only
 * exists on a developer's machine. Local development overrides it through
 * .env.local, which takes precedence over this.
 *
 * This lives in its own module because api.ts and chat.ts must always agree.
 * They each used to carry their own copy of the constant, with a comment
 * asking that the two be swapped together by hand; api.ts was pointed at
 * production and chat.ts was left on localhost, so the forms worked in
 * production while the chat widget could not reach the backend at all.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  "https://norbert-mountain-guide-backend-88zn.onrender.com";
