/*
 * Password hashing for the single admin account.
 *
 * Node's built-in scrypt, deliberately: `bcrypt` and `argon2` are both native
 * addons, and this project already pays that cost once for better-sqlite3.
 * scrypt is memory-hard, which is the property that matters here.
 *
 * Stored format — one self-describing string, so the cost parameters travel
 * with the hash and an old hash keeps verifying after the defaults change:
 *
 *   scrypt$<N>$<r>$<p>$<saltBase64>$<hashBase64>
 *
 * Two rules this module exists to enforce:
 *
 *   1. ASYNC ONLY. `scryptSync` would block the event loop, and the login
 *      route is reachable without a credential — so a synchronous derivation
 *      hands anyone a CPU-exhaustion lever over the public forms, the waiver
 *      route and the chat endpoint, which all share this single thread.
 *   2. AN EXPLICIT `maxmem`. Node defaults it to 32 MiB and scrypt needs
 *      `128 * N * r` bytes, so N=32768, r=8 needs *exactly* 32 MiB and throws
 *      ERR_CRYPTO_INVALID_SCRYPT_PARAMS — a perfectly reasonable-looking
 *      parameter set that fails only at the moment someone tries to log in.
 *
 * The hash lives in `ADMIN_PASSWORD_HASH`, so its parameters are attacker-
 * adjacent in the sense that a typo (or a compromised dashboard) could ask
 * for an absurd amount of memory. `parseAdminPasswordHash` therefore refuses
 * anything above `MAX_MEMORY_BYTES` rather than letting the process OOM.
 */
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { ScryptOptions } from "node:crypto";
import { promisify } from "node:util";

/*
 * `promisify` resolves to scrypt's three-argument overload, which drops the
 * options object — and the options object is where `maxmem` lives. The cast
 * pins the four-argument form so omitting it becomes a compile error.
 */
const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
) => Promise<Buffer>;

/** Cost parameters for newly generated hashes. 128 * 16384 * 8 = 16 MiB. */
const DEFAULT_COST = { N: 16_384, r: 8, p: 1 } as const;

const SALT_LENGTH_BYTES = 16;
const KEY_LENGTH_BYTES = 32;

/** Headroom over the computed requirement, so `maxmem` is never a cliff edge. */
const MAXMEM_FACTOR = 2;

/** Hard ceiling on what a stored hash may ask this process to allocate. */
const MAX_MEMORY_BYTES = 256 * 1024 * 1024;

/** Accepted bounds for a stored hash's own key length. */
const MIN_KEY_LENGTH_BYTES = 16;
const MAX_KEY_LENGTH_BYTES = 64;

const SCHEME = "scrypt";

export interface AdminPasswordHash {
  N: number;
  r: number;
  p: number;
  salt: Buffer;
  hash: Buffer;
}

/** Bytes scrypt will allocate for these parameters, per Node's own estimate. */
function memoryRequiredBytes(N: number, r: number, p: number): number {
  return 128 * N * r + 128 * r * p;
}

function isPositiveInt(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

/**
 * Splits a stored hash into its parts, throwing a plain `Error` (never an
 * `AppError`) for anything malformed — a bad `ADMIN_PASSWORD_HASH` is a
 * configuration problem, not something a request caused.
 *
 * Used by `src/config/env.ts` to reject a mistyped value at boot instead of
 * on the operator's first login attempt.
 */
export function parseAdminPasswordHash(stored: string): AdminPasswordHash {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== SCHEME) {
    throw new Error(`must look like "${SCHEME}$<N>$<r>$<p>$<saltBase64>$<hashBase64>"`);
  }

  const [, rawN, rawR, rawP, rawSalt, rawHash] = parts as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];

  const N = Number(rawN);
  const r = Number(rawR);
  const p = Number(rawP);

  if (!isPositiveInt(N) || !isPositiveInt(r) || !isPositiveInt(p)) {
    throw new Error("N, r and p must all be positive integers");
  }
  // scrypt requires N to be a power of two greater than 1.
  if (N < 2 || (N & (N - 1)) !== 0) {
    throw new Error(`N must be a power of two greater than 1 (got ${N})`);
  }

  const required = memoryRequiredBytes(N, r, p);
  if (required > MAX_MEMORY_BYTES) {
    throw new Error(
      `N=${N}, r=${r}, p=${p} would need ${Math.round(required / 1024 / 1024)} MiB of memory, ` +
        `above this service's ${MAX_MEMORY_BYTES / 1024 / 1024} MiB ceiling`,
    );
  }

  const salt = Buffer.from(rawSalt, "base64");
  const hash = Buffer.from(rawHash, "base64");

  if (salt.length === 0) {
    throw new Error("the salt is empty or not valid base64");
  }
  if (hash.length < MIN_KEY_LENGTH_BYTES || hash.length > MAX_KEY_LENGTH_BYTES) {
    throw new Error(
      `the hash must decode to between ${MIN_KEY_LENGTH_BYTES} and ${MAX_KEY_LENGTH_BYTES} bytes (got ${hash.length})`,
    );
  }

  return { N, r, p, salt, hash };
}

/** Non-throwing form of `parseAdminPasswordHash`, for Zod's `refine`. */
export function isAdminPasswordHash(stored: string): boolean {
  try {
    parseAdminPasswordHash(stored);
    return true;
  } catch {
    return false;
  }
}

async function deriveKey(
  plain: string,
  salt: Buffer,
  { N, r, p }: { N: number; r: number; p: number },
  keyLength: number,
): Promise<Buffer> {
  // `maxmem` is passed explicitly on every call — see this module's docblock.
  return await scryptAsync(plain, salt, keyLength, {
    N,
    r,
    p,
    maxmem: memoryRequiredBytes(N, r, p) * MAXMEM_FACTOR,
  });
}

/** Hashes a plaintext password into the stored format, with a fresh salt. */
export async function hashAdminPassword(plain: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH_BYTES);
  const derived = await deriveKey(plain, salt, DEFAULT_COST, KEY_LENGTH_BYTES);

  return [
    SCHEME,
    DEFAULT_COST.N,
    DEFAULT_COST.r,
    DEFAULT_COST.p,
    salt.toString("base64"),
    derived.toString("base64"),
  ].join("$");
}

/**
 * Verifies `plain` against a stored hash.
 *
 * Returns false for a malformed stored value rather than throwing, so a
 * caller comparing against a deliberately invalid dummy hash (to keep the
 * response time of a wrong *username* indistinguishable from a wrong
 * password) still spends the same work and still gets a clean `false`.
 */
export async function verifyAdminPassword(plain: string, stored: string): Promise<boolean> {
  let parsed: AdminPasswordHash;
  try {
    parsed = parseAdminPasswordHash(stored);
  } catch {
    return false;
  }

  const derived = await deriveKey(plain, parsed.salt, parsed, parsed.hash.length);
  // Lengths match by construction, so timingSafeEqual cannot throw here.
  return timingSafeEqual(derived, parsed.hash);
}

/**
 * A short, non-reversible tag for the password a session was created under.
 *
 * Stored on every row of `admin_sessions` and compared against the current
 * `ADMIN_PASSWORD_HASH` on each request, so rotating the password invalidates
 * every live session immediately — no "log everyone out" plumbing, and no way
 * for a stolen cookie to outlive the credential change meant to shut it out.
 *
 * Eight bytes is plenty: this only has to *change* when the password changes,
 * and it is compared against a value the process already holds in full.
 */
export function passwordFingerprint(storedHash: string): string {
  return createHash("sha256").update(storedHash, "utf8").digest("hex").slice(0, 16);
}

/**
 * Builds a syntactically valid hash that NOTHING can match, reusing the cost
 * parameters of `stored`.
 *
 * The login route verifies against this whenever the submitted username is
 * wrong, so a wrong username costs exactly as much work as a wrong password.
 * Reusing the real hash's N/r/p is the part that matters: a decoy with
 * different parameters would take a measurably different amount of time and
 * reintroduce the username oracle it exists to close.
 *
 * Falls back to today's defaults when `stored` is unusable, so a
 * misconfigured deployment still answers in constant-ish time instead of
 * instantly.
 */
export function createDecoyHash(stored?: string): string {
  let cost: { N: number; r: number; p: number } = DEFAULT_COST;
  let keyLength: number = KEY_LENGTH_BYTES;

  if (stored !== undefined) {
    try {
      const parsed = parseAdminPasswordHash(stored);
      cost = { N: parsed.N, r: parsed.r, p: parsed.p };
      keyLength = parsed.hash.length;
    } catch {
      // Keep the defaults.
    }
  }

  return [
    SCHEME,
    cost.N,
    cost.r,
    cost.p,
    randomBytes(SALT_LENGTH_BYTES).toString("base64"),
    randomBytes(keyLength).toString("base64"),
  ].join("$");
}
