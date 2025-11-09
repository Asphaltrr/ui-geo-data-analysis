"use client";

import { useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

type AuthGateProps = {
  children: React.ReactNode;
};

export function AuthGate({ children }: AuthGateProps): React.ReactNode {
  const { user, loading, authError, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setPending(true);
    try {
      await signIn(email, password);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Connexion impossible";
      setFormError(message);
    } finally {
      setPending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="rounded-md border border-border px-6 py-4 text-sm text-muted-foreground">
          Initialisation de l’accès sécurisé...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Connexion requise</h2>
            <p className="text-sm text-muted-foreground">
              Utilisez les identifiants partagés pour consulter le GeoData Analyst
              Dashboard.
            </p>
          </div>
          <div className="mt-6 space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                placeholder="analyst@geo.local"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Mot de passe
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                placeholder="••••••••"
              />
            </div>
          </div>
          {(formError || authError) && (
            <p className="mt-4 text-sm text-destructive" role="status">
              {formError ?? authError}
            </p>
          )}
          <Button
            type="submit"
            className="mt-6 w-full"
            disabled={pending || !email || !password}
          >
            {pending ? "Connexion..." : "Se connecter"}
          </Button>
        </form>
      </div>
    );
  }

  return <>{children}</>;
}
