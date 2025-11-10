"use client";

const resolvedBase =
  process.env.NEXT_PUBLIC_API_URL ?? process.env.NEXT_PUBLIC_FASTAPI_URL;

if (!resolvedBase) {
  throw new Error(
    "NEXT_PUBLIC_API_URL doit être défini pour accéder à l'API FastAPI.",
  );
}

export const API_BASE_URL = resolvedBase.replace(/\/$/, "");
