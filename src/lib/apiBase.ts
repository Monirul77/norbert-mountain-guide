/*
 * The backend's origin, shared by every transport in src/lib.
 *
 * Inlined at build time by Next.js. The site is a static export, so whatever
 * NEXT_PUBLIC_API_URL holds when `next build` runs is burned into the bundle
 * that ships: the deployed host has to set it as a *build* variable, and
 * changing it afterwards means rebuilding, not restarting.
 *
 * Local development defaults to the backend on port 4000. Production builds
 * default to the deployed backend; deployments can override it at build time.
 *
 * This lives in its own module because api.ts and chat.ts must always agree.
 * They each used to carry their own copy of the constant, with a comment
 * asking that the two be swapped together by hand; api.ts was pointed at
 * production and chat.ts was left on localhost, so the forms worked in
 * production while the chat widget could not reach the backend at all.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "development"
    ? "http://localhost:4000"
    : "https://norbert-mountain-guide-backend-88zn.onrender.com");
