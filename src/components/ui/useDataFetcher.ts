"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as Papa from "papaparse";

type DataFormat = "csv" | "json";

export type UseDataFetcherOptions<TPayload> = {
  url: string;
  format?: DataFormat;
  parser?: (raw: unknown) => TPayload;
  refreshInterval?: number;
  enabled?: boolean;
};

export type UseDataFetcherResult<TPayload> = {
  data: TPayload | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export function useDataFetcher<TPayload = unknown>({
  url,
  format = "csv",
  parser,
  refreshInterval = 30_000,
  enabled = true,
}: UseDataFetcherOptions<TPayload>): UseDataFetcherResult<TPayload> {
  const [data, setData] = useState<TPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const abortController = useRef<AbortController | null>(null);

  const parseCsv = useCallback((raw: string) => {
    const result = Papa.parse(raw, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
    });

    return result.data as TPayload;
  }, []);

  const runFetch = useCallback(async () => {
    if (!enabled || !url) {
      return;
    }

    setLoading(true);

    const controller = new AbortController();
    abortController.current?.abort();
    abortController.current = controller;

    try {
      const response = await fetch(url, {
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const rawPayload =
        format === "csv" ? await response.text() : await response.json();
      const parsed = parser
        ? parser(rawPayload)
        : format === "csv"
          ? parseCsv(rawPayload as string)
          : (rawPayload as TPayload);

      setData(parsed);
      setError(null);
    } catch (fetchError) {
      if ((fetchError as Error).name === "AbortError") {
        return;
      }

      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Impossible de charger les données",
      );
    } finally {
      setLoading(false);
    }
  }, [enabled, format, parseCsv, parser, url]);

  useEffect(() => {
    runFetch();

    if (!enabled) {
      return undefined;
    }

    const intervalId =
      refreshInterval > 0
        ? setInterval(() => {
            void runFetch();
          }, refreshInterval)
        : undefined;

    return () => {
      abortController.current?.abort();
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [enabled, refreshInterval, runFetch]);

  return {
    data,
    loading,
    error,
    refetch: () => runFetch(),
  };
}
