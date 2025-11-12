"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import {
  ClipboardCheck,
  Layers,
  LayoutDashboard,
  Map,
  Menu,
  PlayCircle,
  LogOut,
  Settings,
  Sprout,
  UploadCloud,
  Users2,
  X,
} from "lucide-react";

import UploadAndRun from "@/app/dashboard/UploadAndRun";
import { UserMenu } from "@/components/auth/UserMenu";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/components/auth/auth-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { API_BASE_URL } from "@/lib/apiBase";
import Image from "next/image";
import { useTheme } from "next-themes";

const API_BASE = API_BASE_URL;
const quickStatusLabels: Record<"idle" | "running" | "success" | "error", string> = {
  idle: "Prêt à lancer",
  running: "Pipeline en cours...",
  success: "Pipeline exécuté avec succès",
  error: "Erreur lors de l'exécution",
};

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
  const { resolvedTheme } = useTheme();
  const { signOutUser } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pipelineDialogOpen, setPipelineDialogOpen] = useState(false);
  const [quickRunDialogOpen, setQuickRunDialogOpen] = useState(false);
  const [purgeDialogOpen, setPurgeDialogOpen] = useState(false);
  const [quickRunStatus, setQuickRunStatus] = useState<
    "idle" | "running" | "success" | "error"
  >("idle");
  const [quickRunError, setQuickRunError] = useState<string | null>(null);
  const [quickRunLogs, setQuickRunLogs] = useState<string[]>([]);
  const [quickRunProgress, setQuickRunProgress] = useState<number | null>(null);
  const quickRunLogRef = useRef<HTMLDivElement | null>(null);
  const [purgeStatus, setPurgeStatus] = useState<"idle" | "running" | "success" | "error">("idle");
  const [purgeError, setPurgeError] = useState<string | null>(null);
  const [purgeLogs, setPurgeLogs] = useState<string[]>([]);
  const purgeLogRef = useRef<HTMLDivElement | null>(null);

  const currentTitle = useMemo(() => getCurrentTitle(pathname), [pathname]);

  useEffect(() => {
    if (quickRunLogRef.current) {
      quickRunLogRef.current.scrollTop = quickRunLogRef.current.scrollHeight;
    }
  }, [quickRunLogs]);

  const appendQuickLog = useCallback((line: string) => {
    setQuickRunLogs((prev) => [...prev, line]);
    const match = line.match(/\[PROGRESS\]\s*Step\s+(\d+)\/(\d+)/i);
    if (match) {
      const current = Number(match[1]);
      const total = Number(match[2]);
      if (total > 0) {
        setQuickRunProgress(Math.min(100, Math.round((current / total) * 100)));
      }
    }
  }, []);

  const appendPurgeLog = useCallback((line: string) => {
    setPurgeLogs((prev) => [...prev, line]);
  }, []);

  const startQuickRun = useCallback(async () => {
    setQuickRunStatus("running");
    setQuickRunError(null);
    setQuickRunLogs([]);
    setQuickRunProgress(null);
    try {
      const response = await fetch(`${API_BASE}/run-pipeline`, { method: "POST" });
      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Erreur inconnue");
      }
      if (!response.body) {
        throw new Error("Flux de logs indisponible");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      const processChunk = (chunk: string) => {
        const lines = chunk.split("\n");
        let payload = "";
        for (const line of lines) {
          if (line.startsWith("data:")) {
            payload += `${line.slice(5).trim()}\n`;
          }
        }
        if (payload.trim()) {
          payload
            .trim()
            .split("\n")
            .forEach((entry) => appendQuickLog(entry));
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf("\n\n");
        while (boundary !== -1) {
          const chunk = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          processChunk(chunk);
          boundary = buffer.indexOf("\n\n");
        }
      }

      if (buffer.trim()) {
        processChunk(buffer);
      }

      setQuickRunStatus("success");
    } catch (error) {
      setQuickRunStatus("error");
      setQuickRunError(error instanceof Error ? error.message : "Erreur inattendue");
    }
  }, [appendQuickLog]);

  const purgeStatusLabels: Record<typeof purgeStatus, string> = {
    idle: "Prêt à purger",
    running: "Purge en cours...",
    success: "Purge terminée",
    error: "Erreur lors de la purge",
  };

  const startPurge = useCallback(async () => {
    setPurgeStatus("running");
    setPurgeError(null);
    setPurgeLogs([]);
    try {
      const response = await fetch(`${API_BASE}/purge-data`, { method: "POST" });
      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Erreur inconnue");
      }
      if (!response.body) {
        throw new Error("Flux de logs indisponible");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      const processChunk = (chunk: string) => {
        // SSE lines are prefixed with `data:`; strip and push lines
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data:")) {
            const payload = line.slice(5).trim();
            if (payload) appendPurgeLog(payload);
          }
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf("\n\n");
        while (boundary !== -1) {
          const chunk = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          processChunk(chunk);
          boundary = buffer.indexOf("\n\n");
        }
      }

      if (buffer.trim()) {
        processChunk(buffer);
      }

      setPurgeStatus("success");
    } catch (error) {
      setPurgeStatus("error");
      setPurgeError(error instanceof Error ? error.message : "Erreur inattendue");
    }
  }, [appendPurgeLog]);

  const handlePurgeClick = () => {
    setPurgeDialogOpen(true);
    startPurge();
  };

  const handlePurgeDialogChange = (open: boolean) => {
    setPurgeDialogOpen(open);
    if (!open && purgeStatus !== "running") {
      setPurgeStatus("idle");
      setPurgeLogs([]);
      setPurgeError(null);
    }
  };

  const handleQuickRunClick = () => {
    setQuickRunDialogOpen(true);
    startQuickRun();
  };

  const handleQuickDialogChange = (open: boolean) => {
    setQuickRunDialogOpen(open);
    if (!open && quickRunStatus !== "running") {
      setQuickRunStatus("idle");
      setQuickRunLogs([]);
      setQuickRunProgress(null);
      setQuickRunError(null);
    }
  };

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
          {/* Select logo variant according to resolved theme. Default to dark-on-light (logo-b) until mounted. */}
          <Image
            alt="logo"
            src={mounted && resolvedTheme === "dark" ? "logo-w.svg" : "logo-b.svg"}
            width={40}
            height={40}
          />
          <span className="font-black">OCEAN</span>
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
        <div className="flex items-center gap-2 border-sidebar-border px-6 py-5 text-lg font-semibold">
          {/* Select logo variant according to resolved theme. Default to dark-on-light (logo-b) until mounted. */}
          <Image
            alt="logo"
            src={mounted && resolvedTheme === "dark" ? "logo-w.svg" : "logo-b.svg"}
            width={40}
            height={40}
          />
          <span className="font-black">OCEAN</span>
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
            <div className="hidden md:flex items-center gap-3">
              <Dialog open={quickRunDialogOpen} onOpenChange={handleQuickDialogChange}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  className="gap-2"
                  disabled={quickRunStatus === "running"}
                  onClick={handleQuickRunClick}
                >
                  <PlayCircle className="h-4 w-4" />
                  <span className="hidden sm:inline">Lancer le pipeline</span>
                  <span className="sm:hidden">Pipeline</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Exécution rapide du pipeline</DialogTitle>
                  <DialogDescription>
                    Cette action lance immédiatement l’ensemble des scripts FastAPI.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 overflow-auto  text-sm">
                  <p className="font-medium text-foreground">
                    {quickStatusLabels[quickRunStatus]}
                  </p>
                  {quickRunError ? (
                    <p className="text-xs text-destructive">{quickRunError}</p>
                  ) : null}
                  {quickRunProgress !== null ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
                        <span>Progression</span>
                        <span>{quickRunProgress}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${quickRunProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : null}
                  <div
                    ref={quickRunLogRef}
                    className="h-64 overflow-auto wrounded-md border border-border bg-background/60 p-3 font-mono text-xs"
                  >
                    {quickRunLogs.length ? (
                      quickRunLogs.map((line, index) => (
                        <p key={`${line}-${index}`} className="whitespace-pre-wrap">
                          {line}
                        </p>
                      ))
                    ) : (
                      <p className="text-muted-foreground">
                        Les journaux en direct s’afficheront ici.
                      </p>
                    )}
                  </div>
                </div>
              </DialogContent>
            </Dialog>
              
            <Dialog open={pipelineDialogOpen} onOpenChange={setPipelineDialogOpen}>
              <DialogTrigger asChild>
                <Button type="button" className="gap-2">
                  <UploadCloud className="h-4 w-4" />
                  <span className="hidden sm:inline">Upload & pipeline</span>
                  <span className="sm:hidden">Upload</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Importer les fichiers bruts</DialogTitle>
                  <DialogDescription>
                    Téléchargez les données Excel et GeoJSON puis exécutez le pipeline FastAPI.
                  </DialogDescription>
                </DialogHeader>
                <UploadAndRun className="w-full max-w-none" framed={false} showHeading={false} />
              </DialogContent>
            </Dialog>
            <Dialog open={purgeDialogOpen} onOpenChange={handlePurgeDialogChange}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  className="gap-2"
                  disabled={purgeStatus === "running"}
                  onClick={handlePurgeClick}
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M8 6v14a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                  <span className="hidden sm:inline">Réinitialiser les données</span>
                  <span className="sm:hidden">Reset</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Réinitialisation des données</DialogTitle>
                  <DialogDescription>
                    Cette action supprimera les fichiers dans les répertoires de données. Les journaux s’afficheront en direct ci-dessous.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 overflow-auto text-sm">
                  <p className="font-medium text-foreground">{purgeStatusLabels[purgeStatus]}</p>
                  {purgeError ? <p className="text-xs text-destructive">{purgeError}</p> : null}
                  <div ref={purgeLogRef} className="h-64 overflow-auto rounded-md border border-border bg-background/60 p-3 font-mono text-xs">
                    {purgeLogs.length ? (
                      purgeLogs.map((line, index) => (
                        <p key={`${line}-${index}`} className="whitespace-pre-wrap">{line}</p>
                      ))
                    ) : (
                      <p className="text-muted-foreground">Les journaux de purge s’afficheront ici.</p>
                    )}
                  </div>
                </div>
              </DialogContent>
            </Dialog>
              <ThemeToggle />
              <UserMenu />
            </div>

            {/* Mobile: collapse topbar actions into a single dropdown */}
            <div className="flex md:hidden items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="ghost" size="icon" aria-label="Ouvrir le menu actions">
                    <Menu className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        setSidebarOpen(true);
                      }}
                    >
                      <Menu className="h-4 w-4 mr-2" />
                      Ouvrir le menu
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onSelect={() => {
                        handleQuickRunClick();
                      }}
                    >
                      <PlayCircle className="h-4 w-4 mr-2" />
                      Lancer le pipeline
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onSelect={() => {
                        setPipelineDialogOpen(true);
                      }}
                    >
                      <UploadCloud className="h-4 w-4 mr-2" />
                      Importer les fichiers
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem>
                      <Settings className="h-4 w-4 mr-2" />
                      <div className="flex items-center gap-2">
                        <span>Thème</span>
                        <ThemeToggle />
                      </div>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onSelect={() => {
                        handlePurgeClick();
                      }}
                    >
                      <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M8 6v14a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                      Réinitialiser les données
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      onSelect={() => {
                        void signOutUser();
                      }}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Déconnexion
                    </DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-muted/30 px-4 py-6 md:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
