"use client";

import type { FeatureCollection, Geometry } from "geojson";
import { Sprout, Layers3, AlertTriangle } from "lucide-react";

import { StatCard } from "@/components/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import { useApiResource } from "@/hooks/useApiResource";
import { useDisplayData } from "@/hooks/useDisplayData";

type SurfaceAnomalyRecord = {
  code_plantation?: string;
  code_producteur?: string;
  cooperative?: string;
  superficie_cacao_ha?: number;
  surface_calculee_ha?: number;
  ecart_surface_pct?: number;
  anomalie_surface?: boolean;
};

const numberFormatter = new Intl.NumberFormat("fr-FR");

export default function PlantationsPage(): React.ReactNode {
  const cleanParcels =
    useApiResource<FeatureCollection<Geometry>>("data/clean/parcelles_clean.geojson");
  const rawParcels =
    useApiResource<FeatureCollection<Geometry>>("data/raw/parcelles.geojson");
  const anomalies = useDisplayData<SurfaceAnomalyRecord[]>("anomalies_surface");

  const cleanCount = cleanParcels.data?.features?.length ?? 0;
  const rawCount = rawParcels.data?.features?.length ?? 0;
  const anomalyRows = anomalies.data ?? [];
  const averageDeviation =
    anomalyRows.reduce((acc, row) => acc + Math.abs(row.ecart_surface_pct ?? 0), 0) /
    (anomalyRows.length || 1);

  const topEcart = [...anomalyRows]
    .sort(
      (a, b) =>
        Math.abs(b.ecart_surface_pct ?? 0) - Math.abs(a.ecart_surface_pct ?? 0),
    )
    .slice(0, 10);

  const deviationBuckets = [
    { min: -100, max: -50, label: "−100 à −50%" },
    { min: -50, max: -25, label: "−50 à −25%" },
    { min: -25, max: 0, label: "−25 à 0%" },
    { min: 0, max: 25, label: "0 à 25%" },
    { min: 25, max: 50, label: "25 à 50%" },
    { min: 50, max: 75, label: "50 à 75%" },
    { min: 75, max: 100, label: "75 à 100%" },
    { min: 100, max: Infinity, label: "> 100%" },
  ].map((bucket) => {
    const count = anomalyRows.filter((row) => {
      const ecart = row.ecart_surface_pct ?? 0;
      return ecart >= bucket.min && (bucket.max === Infinity ? true : ecart < bucket.max);
    }).length;
    return { label: bucket.label, count };
  });

  const histogramConfig = {
    count: { label: "Parcelles", color: "var(--color-primary)" },
  } satisfies ChartConfig;

  const scatterData = anomalyRows
    .map((row) => ({
      code: row.code_plantation ?? "N.C.",
      declaree: row.superficie_cacao_ha ?? 0,
      calculee: row.surface_calculee_ha ?? 0,
      anomalie: row.anomalie_surface ?? false,
    }))
    .filter((row) => row.declaree > 0 && row.calculee > 0);

  const maxSurfaceValue =
    scatterData.length > 0
      ? Math.max(...scatterData.flatMap((row) => [row.declaree, row.calculee]))
      : 1;

  const scatterConfig = {
    calculee: { label: "Surface calculée", color: "var(--color-primary)" },
  } satisfies ChartConfig;

  const topAbsoluteGap = anomalyRows
    .map((row) => ({
      code: row.code_plantation ?? "N.C.",
      ecartHa: Math.abs(
        (row.surface_calculee_ha ?? 0) - (row.superficie_cacao_ha ?? 0),
      ),
      signe: (row.surface_calculee_ha ?? 0) - (row.superficie_cacao_ha ?? 0),
    }))
    .sort((a, b) => b.ecartHa - a.ecartHa)
    .slice(0, 12);

  const topGapConfig = {
    ecartHa: { label: "Écart (ha)", color: "var(--color-primary)" },
  } satisfies ChartConfig;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Parcelles clean"
          value={numberFormatter.format(cleanCount)}
          description="data/clean/parcelles_clean.geojson"
          icon={<Sprout className="h-4 w-4 text-muted-foreground" />}
          loading={cleanParcels.isLoading}
          error={cleanParcels.error?.message ?? null}
        />
        <StatCard
          title="Parcelles brutes"
          value={numberFormatter.format(rawCount)}
          description="data/raw/parcelles.geojson"
          icon={<Layers3 className="h-4 w-4 text-muted-foreground" />}
          loading={rawParcels.isLoading}
          error={rawParcels.error?.message ?? null}
        />
        <StatCard
          title="Anomalies détectées"
          value={numberFormatter.format(anomalyRows.length)}
          description="display/by-key/anomalies_surface"
          icon={<AlertTriangle className="h-4 w-4 text-muted-foreground" />}
          loading={anomalies.isLoading}
          error={anomalies.error?.message ?? null}
        />
        <StatCard
          title="Écart moyen"
          value={`${averageDeviation.toFixed(1)} %`}
          description="Différence surface déclarée / calculée"
          icon={<AlertTriangle className="h-4 w-4 text-muted-foreground" />}
          loading={anomalies.isLoading}
          error={anomalies.error?.message ?? null}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Histogramme des écarts (%)</CardTitle>
          </CardHeader>
          <CardContent>
            {anomalyRows.length ? (
              <ChartContainer config={histogramConfig} className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deviationBuckets}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)" }} />
                    <YAxis tick={{ fill: "var(--muted-foreground)" }} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value) => numberFormatter.format(Number(value))}
                        />
                      }
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucune donnée d’écart disponible.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Déclarée vs calculée</CardTitle>
          </CardHeader>
          <CardContent>
            {scatterData.length ? (
              <ChartContainer config={scatterConfig} className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis
                      dataKey="declaree"
                      type="number"
                      name="Déclarée"
                      unit="ha"
                      domain={[0, maxSurfaceValue]}
                      tick={{ fill: "var(--muted-foreground)" }}
                    />
                    <YAxis
                      dataKey="calculee"
                      type="number"
                      name="Calculée"
                      unit="ha"
                      domain={[0, maxSurfaceValue]}
                      tick={{ fill: "var(--muted-foreground)" }}
                    />
                    <ReferenceLine
                      segment={[
                        { x: 0, y: 0 },
                        { x: maxSurfaceValue, y: maxSurfaceValue },
                      ]}
                      stroke="var(--border)"
                      strokeDasharray="4 4"
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value) => `${Number(value).toFixed(2)} ha`}
                        />
                      }
                    />
                    <Scatter data={scatterData}>
                      {scatterData.map((row) => (
                        <Cell
                          key={row.code}
                          fill={
                            row.anomalie
                              ? "var(--color-destructive)"
                              : "var(--color-primary)"
                          }
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">
                Surfaces indisponibles pour ce comparatif.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top écarts absolus (ha)</CardTitle>
          </CardHeader>
          <CardContent>
            {topAbsoluteGap.length ? (
              <ChartContainer config={topGapConfig} className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topAbsoluteGap}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="code" tick={{ fill: "var(--muted-foreground)" }} />
                    <YAxis tick={{ fill: "var(--muted-foreground)" }} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value, _name, entry) =>
                            `${Number(value).toFixed(2)} ha (${entry?.payload?.signe >= 0 ? "+" : "−"})`
                          }
                        />
                      }
                    />
                    <Bar dataKey="ecartHa" radius={[4, 4, 0, 0]}>
                      {topAbsoluteGap.map((row) => (
                        <Cell
                          key={row.code}
                          fill={
                            row.signe >= 0
                              ? "var(--color-primary)"
                              : "var(--color-destructive)"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucun écart exploitable.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top écarts de surface</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {anomalies.isLoading ? (
            <div className="h-32 animate-pulse rounded-md bg-muted" />
          ) : topEcart.length ? (
            <table className="min-w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-2 py-2 text-left">Plantation</th>
                  <th className="px-2 py-2 text-left">Producteur</th>
                  <th className="px-2 py-2 text-left">Coop</th>
                  <th className="px-2 py-2 text-right">Surface calculée (ha)</th>
                  <th className="px-2 py-2 text-right">Écart (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {topEcart.map((row) => (
                  <tr key={row.code_plantation}>
                    <td className="px-2 py-2 font-medium">
                      {row.code_plantation ?? "N.C."}
                    </td>
                    <td className="px-2 py-2">{row.code_producteur ?? "N.C."}</td>
                    <td className="px-2 py-2">{row.cooperative ?? "N.C."}</td>
                    <td className="px-2 py-2 text-right">
                      {row.surface_calculee_ha
                        ? Number(row.surface_calculee_ha).toFixed(2)
                        : "—"}
                    </td>
                    <td className="px-2 py-2 text-right text-primary">
                      {row.ecart_surface_pct
                        ? row.ecart_surface_pct.toFixed(1)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucune anomalie de surface n’est disponible.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
