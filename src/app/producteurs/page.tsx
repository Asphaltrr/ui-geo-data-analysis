"use client";

import { Activity, Target, Users2 } from "lucide-react";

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
import { useDisplayData } from "@/hooks/useDisplayData";

type ProducerRecord = {
  code_producteur?: string;
  cooperative?: string;
  nb_plantations_total?: number;
  nb_anomalies?: number;
  taux_couverture_geo?: number;
  taux_anomalies?: number;
  surface_calculee_totale?: number;
  superficie_decl_totale?: number;
};

type AnomalyRecord = {
  code_plantation?: string;
  code_producteur?: string | number;
  cooperative?: string;
  superficie_cacao_ha?: number;
  surface_calculee_ha?: number;
  ecart_surface_pct?: number;
  anomalie_surface?: boolean;
};

const numberFormatter = new Intl.NumberFormat("fr-FR");
const percentFormatter = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export default function ProducteursPage(): React.ReactNode {
  const producers = useDisplayData<ProducerRecord[]>(
    "synthese_coherence_producteurs",
  );
  const anomaliesParcelles = useDisplayData<AnomalyRecord[]>(
    "anomalies_surface",
  );
  const rows = producers.data ?? [];
  const anomalyRows = anomaliesParcelles.data ?? [];

  const totalProducers = rows.length;
  const avgCoverage =
    rows.reduce((acc, row) => acc + (row.taux_couverture_geo ?? 0), 0) /
    (rows.length || 1);
  const avgAnomalies =
    rows.reduce((acc, row) => acc + (row.taux_anomalies ?? 0), 0) /
    (rows.length || 1);
  const totalPlantations = rows.reduce(
    (acc, row) => acc + (row.nb_plantations_total ?? 0),
    0,
  );

  const topAnomalies = [...rows]
    .sort((a, b) => (b.taux_anomalies ?? 0) - (a.taux_anomalies ?? 0))
    .slice(0, 8);

  const coopAggregates = rows.reduce<Record<string, { count: number; avg: number }>>(
    (acc, row) => {
      const coop = row.cooperative ?? "N.C.";
      if (!acc[coop]) {
        acc[coop] = { count: 0, avg: 0 };
      }
      acc[coop].count += 1;
      acc[coop].avg += row.taux_anomalies ?? 0;
      return acc;
    },
    {},
  );

  const coopStats = Object.entries(coopAggregates)
    .map(([coop, value]) => ({
      coop,
      producteurs: value.count,
      taux: value.count ? value.avg / value.count : 0,
    }))
    .sort((a, b) => b.taux - a.taux)
    .slice(0, 5);

  const histogramBuckets = [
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
      const minMatch = ecart >= bucket.min;
      const maxMatch =
        bucket.max === Infinity ? true : ecart < bucket.max;
      return minMatch && maxMatch;
    }).length;
    return { label: bucket.label, count };
  });

  const histogramConfig = {
    count: { label: "Parcelles", color: "var(--color-primary)" },
  } satisfies ChartConfig;

  const declaredVsCalculated = anomalyRows
    .map((row) => ({
      code: String(row.code_plantation ?? row.code_producteur ?? "N.C."),
      declaree: row.superficie_cacao_ha ?? 0,
      calculee: row.surface_calculee_ha ?? 0,
      anomalie: row.anomalie_surface ?? false,
    }))
    .filter((row) => row.declaree > 0 && row.calculee > 0);

  const declaredChartConfig = {
    calculee: { label: "Surface calculée", color: "var(--color-primary)" },
  } satisfies ChartConfig;

  const maxSurfaceValue =
    declaredVsCalculated.length > 0
      ? Math.max(
          ...declaredVsCalculated.flatMap((row) => [
            row.declaree,
            row.calculee,
          ]),
        )
      : 1;

  const anomalyRateData = rows
    .map((row) => {
      const code = row.code_producteur ?? "N.C.";
      const anomaliesCount = anomalyRows.filter(
        (item) => String(item.code_producteur ?? "") === code,
      ).length;
      const totalParcelles = row.nb_plantations_total ?? 0;
      const rate =
        totalParcelles > 0
          ? (anomaliesCount / totalParcelles) * 100
          : anomaliesCount > 0
            ? 100
            : 0;
      return { code, anomaliesCount, rate };
    })
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 12);

  const anomalyRateConfig = {
    rate: { label: "Taux d’anomalies (%)", color: "var(--color-primary)" },
  } satisfies ChartConfig;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Producteurs suivis"
          value={numberFormatter.format(totalProducers)}
          description="synthese_coherence_producteurs"
          icon={<Users2 className="h-4 w-4 text-muted-foreground" />}
          loading={producers.isLoading}
          error={producers.error?.message ?? null}
        />
        <StatCard
          title="Plantations déclarées"
          value={numberFormatter.format(totalPlantations)}
          description="Somme nb_plantations_total"
          icon={<Activity className="h-4 w-4 text-muted-foreground" />}
          loading={producers.isLoading}
          error={producers.error?.message ?? null}
        />
        <StatCard
          title="Couverture moyenne"
          value={percentFormatter.format(avgCoverage / 100)}
          description="Taux couverture géo"
          icon={<Target className="h-4 w-4 text-muted-foreground" />}
          loading={producers.isLoading}
          error={producers.error?.message ?? null}
        />
        <StatCard
          title="Taux anomalies moyen"
          value={percentFormatter.format(avgAnomalies / 100)}
          description="Tous producteurs"
          icon={<Activity className="h-4 w-4 text-muted-foreground" />}
          loading={producers.isLoading}
          error={producers.error?.message ?? null}
        />
      </div>

      <div className="grid gap-6 2xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Histogramme des écarts de surface</CardTitle>
          </CardHeader>
          <CardContent>
            {anomalyRows.length ? (
              <ChartContainer
                config={histogramConfig}
                className="h-[320px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histogramBuckets}>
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
                    <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucune anomalie de surface disponible.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Surface déclarée vs calculée</CardTitle>
          </CardHeader>
          <CardContent>
            {declaredVsCalculated.length ? (
              <ChartContainer
                config={declaredChartConfig}
                className="h-[320px] w-full"
              >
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
                    <Scatter data={declaredVsCalculated} name="Parcelles">
                      {declaredVsCalculated.map((row) => (
                        <Cell
                          key={`${row.code}-${row.declaree}`}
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
                Pas de surfaces déclarées/calculées exploitables.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Taux d’anomalies par producteur</CardTitle>
          </CardHeader>
          <CardContent>
            {anomalyRateData.length ? (
              <ChartContainer
                config={anomalyRateConfig}
                className="h-[320px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={anomalyRateData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="code" tick={{ fill: "var(--muted-foreground)" }} />
                    <YAxis tick={{ fill: "var(--muted-foreground)" }} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value, _name, entry) =>
                            `${Number(value).toFixed(1)}% (${entry?.payload?.anomaliesCount ?? 0} parcelles)`
                          }
                        />
                      }
                    />
                    <Bar dataKey="rate" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">
                Pas assez de données pour calculer les taux d’anomalies.
              </p>
            )}
          </CardContent>
        </Card>
      </div>


      <Card>
        <CardHeader>
          <CardTitle>Top producteurs à surveiller</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {producers.isLoading ? (
            <div className="h-32 animate-pulse rounded-md bg-muted" />
          ) : topAnomalies.length ? (
            <table className="min-w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-2 py-2 text-left">Code</th>
                  <th className="px-2 py-2 text-left">Coopérative</th>
                  <th className="px-2 py-2 text-right">Taux anomalies</th>
                  <th className="px-2 py-2 text-right">Couverture géo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {topAnomalies.map((producer) => (
                  <tr key={producer.code_producteur}>
                    <td className="px-2 py-2 font-medium">
                      {producer.code_producteur ?? "N.C."}
                    </td>
                    <td className="px-2 py-2">{producer.cooperative ?? "N.C."}</td>
                    <td className="px-2 py-2 text-right text-primary">
                      {percentFormatter.format((producer.taux_anomalies ?? 0) / 100)}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {percentFormatter.format(
                        (producer.taux_couverture_geo ?? 0) / 100,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucun producteur n’a encore été référencé.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Coopératives les plus sensibles</CardTitle>
        </CardHeader>
        <CardContent>
          {coopStats.length ? (
            <ul className="space-y-3 text-sm">
              {coopStats.map((coop) => (
                <li
                  key={coop.coop}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                >
                  <div>
                    <p className="font-medium">{coop.coop}</p>
                    <p className="text-xs text-muted-foreground">
                      {numberFormatter.format(coop.producteurs)} producteurs suivis
                    </p>
                  </div>
                  <span className="text-primary font-semibold">
                    {percentFormatter.format(coop.taux / 100)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucune coopérative n’est disponible pour le moment.
            </p>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
