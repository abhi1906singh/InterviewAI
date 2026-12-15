"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useClerk } from "@clerk/nextjs";
import { Loader2, RefreshCw, LogOut } from "lucide-react";

const SYNC_ATTEMPT_KEY = "interviewai_dashboard_auth_sync";
const SYNC_WINDOW_MS = 15_000;

/**
 * Clears the dashboard sync throttle key once the server has verified the session.
 */
export function DashboardSyncReset() {
  useEffect(() => {
    try {
      sessionStorage.removeItem(SYNC_ATTEMPT_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return null;
}

/**
 * Handles client-side auth verification fallback when DashboardPage receives no server userId.
 * Forces a full document navigation if the browser is signed in so Clerk middleware/proxy can
 * complete a session handshake or cookie refresh instead of bouncing back to /sign-in.
 */
export default function DashboardAuthGate() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const [syncFailed, setSyncFailed] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      try {
        sessionStorage.removeItem(SYNC_ATTEMPT_KEY);
      } catch {
        // Ignore storage errors
      }
      router.replace("/sign-in");
      return;
    }

    let cancelled = false;

    async function syncSessionAndReload() {
      let lastAttempt = 0;
      try {
        lastAttempt = Number(sessionStorage.getItem(SYNC_ATTEMPT_KEY) || "0");
      } catch {
        lastAttempt = 0;
      }

      if (lastAttempt && Date.now() - lastAttempt < SYNC_WINDOW_MS) {
        await Promise.resolve();
        if (!cancelled) {
          setSyncFailed(true);
        }
        return;
      }

      try {
        await getToken({ skipCache: true });
      } catch {
        // Proceed with full document reload so Clerk proxy can run handshake
      }

      if (cancelled) return;

      // Record attempt only right before reloading so React StrictMode double-effects
      // do not falsely trip the reload-window guard before a reload actually occurs.
      try {
        sessionStorage.setItem(SYNC_ATTEMPT_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }

      window.location.replace("/dashboard");
    }

    void syncSessionAndReload();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, getToken, router]);

  if (syncFailed) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            Unable to verify your session on the server
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            You appear signed in on this browser, but the server could not verify
            your session cookie. If you are running locally, please check that
            your system clock is synced and your Clerk keys match.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.removeItem(SYNC_ATTEMPT_KEY);
                } catch {
                  // Ignore
                }
                window.location.replace("/dashboard");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Dashboard
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.removeItem(SYNC_ATTEMPT_KEY);
                } catch {
                  // Ignore
                }
                void signOut({ redirectUrl: "/sign-in" });
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out &amp; Sign In Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4">
      <Loader2 className="h-9 w-9 text-indigo-600 animate-spin mb-3" />
      <p className="text-sm font-medium text-gray-600">
        Verifying your session...
      </p>
    </div>
  );
}
