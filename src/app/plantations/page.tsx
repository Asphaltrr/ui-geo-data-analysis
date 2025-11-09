"use client";

import type { FeatureCollection, Geometry } from "geojson";
import { Sprout, Layers3, AlertTriangle } from "lucide-react";

import { StatCard } from "@/components/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApiResource } from "@/hooks/useApiResource";
import { useDisplayData } from "@/hooks/useDisplayData";

type SurfaceAnomalyRecord = {
  code_plantation?: string;
  code_producteur?: string;
  cooperative?: string;
  superficie_cacao_ha?: number;
  surface_calculee_ha?: number;
  ecart_surface_pct?: number;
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
