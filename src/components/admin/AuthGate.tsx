"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  fetchSession,
  setUnauthorizedHandler,
  signOut as apiSignOut,
  type AdminSessionData,
} from "@/lib/admin/adminApi";
import LoginForm from "@/components/admin/LoginForm";

/*
 * The portal's front door.
 *
 * It is worth being clear about what this is and is not. It is a convenience:
 * it decides which of two screens to render. It is NOT the access control —
 * every byte of data comes from `/api/v1/admin/*`, which is gated server-side
 * by a session cookie this code cannot read (`HttpOnly`) and could not forge
 * if it could. Editing anything in this file in a browser devtools console
 * reveals an empty dashboard, because the API still answers 401.
 *
 * That division is forced rather than chosen: the site is a static export, so
 * there is no server-side render to gate a page before it is sent.
 */

interface AuthState {
  session: AdminSessionData | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function useAdminAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAdminAuth must be used inside <AuthGate>");
  return context;
}

type Status = "checking" | "signed-in" | "signed-out";

export default function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");
  const [session, setSession] = useState<AdminSessionData | null>(null);

  const check = useCallback((signal?: AbortSignal) => {
    return fetchSession(signal)
      .then((data) => {
        setSession(data);
        setStatus("signed-in");
      })
      .catch(() => {
        setSession(null);
        setStatus("signed-out");
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void check(controller.signal);
    return () => controller.abort();
  }, [check]);

  /*
   * A 401 from any call on any page lands here. The session can end between
   * two clicks — the idle window elapsing, the password being rotated, the
   * operator signing in from another browser (one account, one session) — and
   * every one of those should put the login form back without the operator
   * having to work out what happened.
   */
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
      setStatus("signed-out");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await apiSignOut();
    } finally {
      // Whatever the server said, this browser is done with the session.
      setSession(null);
      setStatus("signed-out");
    }
  }, []);

  const value = useMemo<AuthState>(() => ({ session, signOut }), [session, signOut]);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-t-bg">
        <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-t-muted">
          Checking session…
        </p>
      </div>
    );
  }

  if (status === "signed-out") {
    return <LoginForm onSignedIn={() => void check()} />;
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
