"use client";

import { useMemo } from "react";
import {
  useQuery,
  type UseQueryOptions,
  type UseQueryResult,
} from "@tanstack/react-query";

const DEFAULT_API_BASE =
  process.env.NEXT_PUBLIC_FASTAPI_URL ?? "http://localhost:8000";

type ApiResourceOptions<TPayload> = Omit<
  UseQueryOptions<TPayload, Error>,
  "queryKey" | "queryFn"
> & {
  refetchInterval?: number;
};

type ApiResourceResult<TPayload> = UseQueryResult<TPayload, Error> & {
  endpoint: string;
  loading: boolean;
  errorMessage: string | null;
};

const buildEndpoint = (path: string): string => {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const base = DEFAULT_API_BASE.replace(/\/$/, "");
  const normalizedPath = path.replace(/^\//, "");
  return `${base}/${normalizedPath}`;
};

export function useApiResource<TPayload = unknown>(
  path: string,
  options?: ApiResourceOptions<TPayload>,
): ApiResourceResult<TPayload> {
  const endpoint = useMemo(() => buildEndpoint(path), [path]);

  const query = useQuery<TPayload, Error>({
    queryKey: ["resource", endpoint],
    queryFn: async () => {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} - ${response.statusText}`);
      }
      return (await response.json()) as TPayload;
    },
    refetchInterval: options?.refetchInterval ?? 60_000,
    staleTime: options?.staleTime ?? 120_000,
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
