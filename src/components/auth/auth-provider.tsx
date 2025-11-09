"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type AuthUser = {
  email: string;
  signedInAt: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "geo-data-analyst-session";
const allowedEmail =
  (process.env.NEXT_PUBLIC_APP_USER || "analyst@geo.local").toLowerCase();
const allowedPassword =
  process.env.NEXT_PUBLIC_APP_PASSWORD || "geodata-2025";

const readSession = (): AuthUser | null => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

const persistSession = (session: AuthUser | null) => {
  if (typeof window === "undefined") {
    return;
  }

  if (session) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
  }
};

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactNode {
  // Start with null on the initial render so server and client markup match.
  // Read the persisted session only after mount to avoid hydration mismatches.
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // On mount, read persisted session and subscribe to storage events.
  useEffect(() => {
    const handleStorage = () => setUser(readSession());

    // Read session once on client mount. Defer state updates to a microtask
    // to avoid synchronous setState inside the effect (which can trigger
    // cascading renders and trips the linter rule).
    Promise.resolve().then(() => {
      setUser(readSession());
      setLoading(false);
    });

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    const normalizedEmail = email.trim().toLowerCase();

    if (
      normalizedEmail !== allowedEmail ||
      password.trim() !== allowedPassword
    ) {
      const errorMessage =
        "Identifiants incorrects. Vérifiez l’email ou le mot de passe.";
      setAuthError(errorMessage);
      throw new Error(errorMessage);
    }

    const session: AuthUser = {
      email: normalizedEmail,
      signedInAt: new Date().toISOString(),
    };
    persistSession(session);
    setUser(session);
  }, []);

  const signOutUser = useCallback(async () => {
    persistSession(null);
    setUser(null);
  }, []);

  const contextValue = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authError,
      signIn,
      signOutUser,
    }),
    [authError, loading, signIn, signOutUser, user],
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé à l’intérieur de AuthProvider.");
  }
  return context;
}
