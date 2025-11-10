"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { API_BASE_URL } from "@/lib/apiBase";
import { cn } from "@/lib/utils";

type StatusState =
  | "idle"
  | "uploading"
  | "upload_success"
  | "upload_error"
  | "running"
  | "run_success"
  | "run_error";

type UploadAndRunProps = {
  className?: string;
  showHeading?: boolean;
  framed?: boolean;
};

const API_BASE = API_BASE_URL;

const statusMessages: Record<StatusState, string> = {
  idle: "",
  uploading: "⏳ Téléversement en cours...",
  upload_success: "✅ Fichiers importés avec succès",
  upload_error: "❌ Erreur lors de l'import des fichiers",
  running: "⚙️ Exécution du pipeline en cours...",
  run_success: "✅ Pipeline exécuté avec succès !",
  run_error: "❌ Erreur lors de l'exécution du pipeline",
};

export default function UploadAndRun({
  className,
  showHeading = true,
  framed = true,
}: UploadAndRunProps): React.ReactNode {
  const [coopFile, setCoopFile] = useState<File | null>(null);
  const [parcelleFile, setParcelleFile] = useState<File | null>(null);
  const [status, setStatus] = useState<StatusState>("idle");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [canRunPipeline, setCanRunPipeline] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const appendLog = useCallback((line: string) => {
    setLogs((prev) => [...prev, line]);
    const match = line.match(/\[PROGRESS\]\s*Step\s+(\d+)\/(\d+)/i);
    if (match) {
      const current = Number(match[1]);
      const total = Number(match[2]);
      if (total > 0) {
        setProgress(Math.min(100, Math.round((current / total) * 100)));
      }
    }
  }, []);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const handleUpload = async () => {
    setErrorDetail(null);
    setLogs([]);
    setProgress(null);

    if (!coopFile || !parcelleFile) {
      setStatus("upload_error");
      setErrorDetail("Merci de sélectionner les deux fichiers requis.");
      return;
    }

    try {
      setStatus("uploading");
      const formData = new FormData();
      formData.append("cooperatives_data", coopFile);
      formData.append("parcelles_geojson", parcelleFile);

      const response = await fetch(`${API_BASE}/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Erreur inconnue");
      }

      setStatus("upload_success");
      setCanRunPipeline(true);
    } catch (error) {
      setStatus("upload_error");
      setErrorDetail(
        error instanceof Error ? error.message : "Erreur inattendue",
      );
    }
  };

  const handleRunPipeline = async () => {
    setErrorDetail(null);
    setLogs([]);
    setProgress(null);
    setStatus("running");

    try {
      const response = await fetch(`${API_BASE}/run-pipeline`, {
        method: "POST",
      });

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
        let dataPayload = "";
        for (const line of lines) {
          if (line.startsWith("data:")) {
            dataPayload += `${line.slice(5).trim()}\n`;
          }
        }
        if (dataPayload.trim()) {
          dataPayload
            .trim()
            .split("\n")
            .forEach((entry) => appendLog(entry));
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

      setStatus("run_success");
    } catch (error) {
      setStatus("run_error");
      setErrorDetail(
        error instanceof Error ? error.message : "Erreur inattendue",
      );
    }
  };

  return (
    <div
      className={cn(
        framed
          ? "max-w-xl rounded-xl border border-border bg-card p-6 shadow-sm"
          : "w-full space-y-4 overflow-auto",
        className,
      )}
    >
      {showHeading ? (
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Import & exécution du pipeline
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Sélectionnez vos fichiers bruts, uploadez-les puis lancez le pipeline de
            nettoyage.
          </p>
        </div>
      ) : null}

      <div className={cn("space-y-4", showHeading ? "mt-6" : "mt-2") }>
        <div>
          <label className="block text-sm font-medium text-foreground">
            Fichier coopératives (.xlsx)
          </label>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setCoopFile(file);
            }}
            className="mt-1 w-full cursor-pointer rounded-md border border-dashed border-border bg-background px-3 py-2 text-sm text-muted-foreground file:mr-4 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:text-primary focus:border-primary focus:outline-none"
          />
          {coopFile ? (
            <p className="mt-1 text-xs text-muted-foreground">{coopFile.name}</p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground">
            Fichier parcelles (.geojson)
          </label>
          <input
            type="file"
            accept=".geojson,.json"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setParcelleFile(file);
            }}
            className="mt-1 w-full cursor-pointer rounded-md border border-dashed border-border bg-background px-3 py-2 text-sm text-muted-foreground file:mr-4 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:text-primary focus:border-primary focus:outline-none"
          />
          {parcelleFile ? (
            <p className="mt-1 text-xs text-muted-foreground">{parcelleFile.name}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleUpload}
            disabled={status === "uploading"}
            className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "uploading" ? "Téléversement..." : "Uploader"}
          </button>
          {canRunPipeline ? (
            <button
              type="button"
              onClick={handleRunPipeline}
              disabled={status === "running"}
              className="inline-flex items-center rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === "running" ? "En cours..." : "Lancer le pipeline"}
            </button>
          ) : (
            <span className="text-xs text-muted-foreground">
              Le lancement sera disponible après l’import.
            </span>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-md border border-dashed border-border bg-muted/50 p-4 text-sm">
        <p className="font-medium text-foreground">
          {statusMessages[status] || "En attente d’action."}
        </p>
        {errorDetail ? (
          <p className="mt-1 text-xs text-destructive">{errorDetail}</p>
        ) : null}
        {progress !== null ? (
          <div className="mt-4 space-y-1">
            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
              <span>Progression pipeline</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : null}
        <div
          ref={logContainerRef}
          className="mt-4 h-48 overflow-y-auto rounded-md border border-border bg-background/60 p-3 font-mono text-xs"
        >
          {logs.length ? (
            logs.map((line, index) => (
              <p key={`${line}-${index}`} className="whitespace-pre-wrap">
                {line}
              </p>
            ))
          ) : (
            <p className="text-muted-foreground">
              Les journaux d’exécution apparaîtront ici.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
