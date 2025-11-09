"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState, type ComponentType } from "react";
import {
  ChartBar,
  ClipboardCheck,
  Layers,
  LayoutDashboard,
  Map,
  Menu,
  Settings,
  Sprout,
  Users2,
  X,
} from "lucide-react";

import { UserMenu } from "@/components/auth/UserMenu";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import Image from "next/image";

type NavLink = {
  title: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
};

type NavSection = {
  label: string;
  links: NavLink[];
};

const navigationSections: NavSection[] = [
  {
    label: "Vue globale",
    links: [{ title: "Vue d’ensemble", href: "/", icon: LayoutDashboard }],
  },
  {
    label: "Qualité & audit",
    links: [
      { title: "Analyses", href: "/analyses", icon: ChartBar },
      { title: "Audit nettoyage", href: "/audit", icon: ClipboardCheck },
    ],
  },
  {
    label: "Entités",
    links: [
      { title: "Producteurs", href: "/producteurs", icon: Users2 },
      { title: "Plantations", href: "/plantations", icon: Sprout },
    ],
  },
  {
    label: "Cartographie",
    links: [{ title: "Cartes & diagnostic", href: "/cartes", icon: Map }],
  },
  {
    label: "Configuration",
    links: [{ title: "Paramètres", href: "/settings", icon: Settings }],
  },
];

const flatNavigation = navigationSections.flatMap((section) => section.links);

const getCurrentTitle = (pathname: string): string => {
  const found =
    flatNavigation.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) ?? flatNavigation[0];
  return found.title;
};

const isItemActive = (pathname: string, item: NavLink): boolean => {
  if (item.href === "/") {
    return pathname === "/";
  }
  return pathname.startsWith(item.href);
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTitle = useMemo(() => getCurrentTitle(pathname), [pathname]);

  const renderNavSections = (onNavigate?: () => void) =>
    navigationSections.map((section) => (
      <div key={section.label} className="space-y-2">
        <p className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
          {section.label}
        </p>
        <div className="flex flex-col gap-1">
          {section.links.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(pathname, item);
            return (
              <Link
                key={item.title}
                href={item.href}
                onClick={() => {
                  setSidebarOpen(false);
                  onNavigate?.();
                }}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </div>
      </div>
    ));

  return (
    <div className="flex h-full bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden h-full w-64 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar/95 text-sidebar-foreground md:flex">
        <div className="flex items-center gap-2 border-b border-sidebar-border px-6 py-5 text-lg font-semibold">
          <Image alt="logo" src={"logo.svg"} width={40} height={40} />
          Manu Geo Data
        </div>
        <nav className="flex flex-1 flex-col gap-4 px-3 py-4">
          {renderNavSections()}
        </nav>
        <div className="border-t border-sidebar-border px-6 py-4 text-xs text-muted-foreground">
          Pipeline FastAPI connecté
        </div>
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden">
          <div className="h-full w-72 max-w-[80%] bg-sidebar text-sidebar-foreground shadow-xl">
            <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-4">
              <div className="flex items-center gap-2 font-semibold">
                <Layers className="h-5 w-5 text-sidebar-primary" />
                GeoData Analyst
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fermer le menu"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <nav className="flex flex-col gap-4 px-4 py-4">
              {renderNavSections(() => setSidebarOpen(false))}
            </nav>
          </div>
        </div>
      ) : null}

      <div className="flex h-full flex-1 flex-col">
        <header className="sticky top-0 z-10 flex flex-shrink-0 items-center justify-between gap-4 border-b border-border bg-background/80 px-4 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:px-8">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                GeoData Analyst
              </p>
              <h1 className="text-xl font-semibold md:text-2xl">
                {currentTitle}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <UserMenu />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="md:hidden"
              aria-label="Ouvrir le menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-muted/30 px-4 py-6 md:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
