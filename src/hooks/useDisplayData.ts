"use client";

import { useMemo } from "react";

import {
  useDataFetcher,
  type UseDataFetcherOptions,
  type UseDataFetcherResult,
} from "@/components/ui/useDataFetcher";

const DEFAULT_API_BASE = process.env.NEXT_PUBLIC_FASTAPI_URL ?? "http://localhost:8000";

export function useDisplayData<TPayload = unknown>(
  key: string,
  options?: Omit<UseDataFetcherOptions<TPayload>, "url" | "format">,
): UseDataFetcherResult<TPayload> & { endpoint: string } {
  const endpoint = useMemo(
    () => `${DEFAULT_API_BASE.replace(/\/$/, "")}/display/by-key/${key}`,
    [key],
  );

  const result = useDataFetcher<TPayload>({
    url: endpoint,
    format: "json",
    ...options,
  });

  return { ...result, endpoint };
}
