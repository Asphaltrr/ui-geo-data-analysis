"use client";

import { useMemo } from "react";
import {
  useQuery,
  type UseQueryOptions,
  type UseQueryResult,
} from "@tanstack/react-query";

const DEFAULT_API_BASE =
  process.env.NEXT_PUBLIC_FASTAPI_URL ?? "http://localhost:8000";

type DisplayQueryOptions<TPayload> = Omit<
  UseQueryOptions<TPayload, Error>,
  "queryKey" | "queryFn"
> & {
  refetchInterval?: number;
};

type DisplayQueryResult<TPayload> = UseQueryResult<TPayload, Error> & {
  endpoint: string;
  loading: boolean;
  errorMessage: string | null;
};

export function useDisplayData<TPayload = unknown>(
  key: string,
  options?: DisplayQueryOptions<TPayload>,
): DisplayQueryResult<TPayload> {
  const endpoint = useMemo(
    () => `${DEFAULT_API_BASE.replace(/\/$/, "")}/display/by-key/${key}`,
    [key],
  );

  const query = useQuery<TPayload, Error>({
    queryKey: ["display", key],
    queryFn: async () => {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} - ${response.statusText}`);
      }
      return (await response.json()) as TPayload;
    },
    refetchInterval: options?.refetchInterval ?? 30_000,
    staleTime: options?.staleTime ?? 60_000,
    enabled: options?.enabled ?? true,
    ...options,
  });

  return {
    ...query,
    endpoint,
    loading: query.isLoading,
    errorMessage: query.error?.message ?? null,
  };
}
