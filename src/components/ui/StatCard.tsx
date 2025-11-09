"use client";

import type { JSX, ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type StatCardProps = {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  loading?: boolean;
  error?: string | null;
};

export function StatCard({
  title,
  value,
  description,
  icon,
  loading,
  error,
}: StatCardProps): JSX.Element {
  return (
    <Card className="bg-card/80 backdrop-blur">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {icon}
      </CardHeader>
      <CardContent className="space-y-2">
        {loading ? (
          <div className="h-8 w-24 animate-pulse rounded-md bg-muted" />
        ) : (
          <div className="text-3xl font-semibold tracking-tight">
            {value ?? "—"}
          </div>
        )}
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
        {error ? (
          <p className="text-xs text-destructive" role="status">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
