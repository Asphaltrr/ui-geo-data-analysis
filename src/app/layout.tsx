import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import {
  ChartBar,
  Layers,
  LayoutDashboard,
  Map,
  Settings,
} from "lucide-react";

import { AuthGate } from "@/components/auth/AuthGate";
import { AuthProvider } from "@/components/auth/auth-provider";
import { UserMenu } from "@/components/auth/UserMenu";
import { QueryProvider } from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const navigation = [
  { title: "Vue d’ensemble", href: "/", icon: LayoutDashboard },
  { title: "Analyses", href: "/analyses", icon: ChartBar },
  { title: "Cartographie", href: "/cartes", icon: Map },
  { title: "Paramètres", href: "/settings", icon: Settings },
] as const;

export const metadata: Metadata = {
  title: "GeoData Analyst Dashboard",
  description:
    "Interface Next.js connectée au pipeline FastAPI géospatial de KOUAME_CHRISTIAN",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} h-screen overflow-hidden bg-background font-sans antialiased`}
      >
        <ThemeProvider>
          <QueryProvider>
            <AuthProvider>
              <AuthGate>
                <div className="flex h-full overflow-hidden bg-background text-foreground">
                  <aside className="hidden w-64 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar/95 text-sidebar-foreground md:flex">
                    <div className="flex items-center gap-2 border-b border-sidebar-border px-6 py-5 text-lg font-semibold">
                      <Layers className="h-5 w-5 text-sidebar-primary" />
                      GeoData Analyst
                    </div>
                    <nav className="flex flex-1 flex-col gap-1 px-3 py-4 text-sm">
                      {navigation.map((item) => {
                        const Icon = item.icon;
                        const isActive = item.href === "/";

                        return (
                          <Link
                            key={item.title}
                            href={item.href}
                            className={`flex items-center gap-3 rounded-md px-3 py-2 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${isActive ? "bg-sidebar-primary text-sidebar-primary-foreground" : ""}`}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{item.title}</span>
                          </Link>
                        );
                      })}
                    </nav>
                    <div className="border-t border-sidebar-border px-6 py-4 text-xs text-muted-foreground">
                      Pipeline FastAPI connecté
                    </div>
                  </aside>
                  <div className="flex flex-1 flex-col overflow-hidden">
                    <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-background/80 px-4 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:px-8">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          Pilotage FastAPI
                        </p>
                        <h1 className="text-xl font-semibold md:text-2xl">
                          Dashboard géospatial
                        </h1>
                      </div>
                      <div className="flex items-center gap-3">
                        <ThemeToggle />
                        <UserMenu />
                      </div>
                    </header>
                    <main className="flex-1 overflow-y-auto overflow-x-hidden bg-muted/30 px-4 py-6 md:px-8">
                      {children}
                    </main>
                  </div>
                </div>
              </AuthGate>
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
