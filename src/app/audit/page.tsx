"use client";

import { ClipboardCheck, Database, Layers3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

import { StatCard } from "@/components/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useDisplayData } from "@/hooks/useDisplayData";

type DataCleaningDataset = {
  dataset: string;
  rows_raw: number;
  rows_clean: number;
  rows_removed: number;
  rows_removed_pct?: number;
  percent_retained: number;
  missing_values_raw?: number;
  missing_values_clean?: number;
  missing_values_reduction?: number;
  columns_added?: string[];
  columns_removed?: string[];
  columns_raw?: string[];
  columns_clean?: string[];
  type_changes?: Record<
    string,
    {
      from: string;
      to: string;
    }
  >;
  crs_raw?: string;
  crs_clean?: string;
  invalid_geometries_fixed?: number;
};

type DataCleaningAudit = {
  timestamp: string;
  datasets: DataCleaningDataset[];
};

const numberFormatter = new Intl.NumberFormat("fr-FR");
const percentFormatter = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export default function AuditPage(): React.ReactNode {
  const audit = useDisplayData<DataCleaningAudit>("data_cleaning_audit");
  const datasets = audit.data?.datasets ?? [];
  const generatedAt = audit.data?.timestamp
    ? new Date(audit.data.timestamp)
    : null;

  const totalDatasets = datasets.length;
  const totalRowsRaw = datasets.reduce((acc, item) => acc + (item.rows_raw ?? 0), 0);
  const totalRowsClean = datasets.reduce(
    (acc, item) => acc + (item.rows_clean ?? 0),
    0,
  );
  const averageRetention =
    datasets.length > 0
      ? datasets.reduce((acc, item) => acc + (item.percent_retained ?? 0), 0) /
        datasets.length
      : 0;

const rowComparisonData = datasets.map((dataset) => ({
    dataset: dataset.dataset.replaceAll("_", " "),
    brut: dataset.rows_raw ?? 0,
    nettoye: dataset.rows_clean ?? 0,
  }));

  const retentionData = datasets.map((dataset) => ({
    dataset: dataset.dataset.replaceAll("_", " "),
    retention: dataset.percent_retained ?? 0,
    missing: dataset.missing_values_reduction ?? 0,
  }));

  const columnChurnData = datasets.map((dataset) => ({
    dataset: dataset.dataset.replaceAll("_", " "),
    ajoutees: dataset.columns_added?.length ?? 0,
    retirees: dataset.columns_removed?.length ?? 0,
  }));

  const rowChartConfig = {
    brut: { label: "Brut", color: "var(--color-muted-foreground)" },
    nettoye: { label: "Nettoyé", color: "var(--color-primary)" },
  } satisfies ChartConfig;

const retentionChartConfig = {
  retention: { label: "Rétention (%)", color: "var(--color-primary)" },
  missing: {
    label: "Variation valeurs manquantes",
    color: "var(--color-destructive)",
  },
} satisfies ChartConfig;

  const churnChartConfig = {
    ajoutees: { label: "Ajoutées", color: "var(--color-primary)" },
    retirees: { label: "Retirées", color: "var(--color-muted-foreground)" },
  } satisfies ChartConfig;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Jeux audités"
          value={numberFormatter.format(totalDatasets)}
          description="datasets passés par le pipeline"
          icon={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}
          loading={audit.isLoading}
          error={audit.error?.message ?? null}
        />
        <StatCard
          title="Lignes brutes"
          value={numberFormatter.format(totalRowsRaw)}
          description="Avant nettoyage"
          icon={<Database className="h-4 w-4 text-muted-foreground" />}
          loading={audit.isLoading}
          error={audit.error?.message ?? null}
        />
        <StatCard
          title="Lignes nettoyées"
          value={numberFormatter.format(totalRowsClean)}
          description="Après nettoyage"
          icon={<Layers3 className="h-4 w-4 text-muted-foreground" />}
          loading={audit.isLoading}
          error={audit.error?.message ?? null}
        />
        <StatCard
          title="Rétention moyenne"
          value={percentFormatter.format(averageRetention / 100)}
          description="rows_clean / rows_raw"
          icon={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}
          loading={audit.isLoading}
          error={audit.error?.message ?? null}
        />
      </div>

      {datasets.length ? (
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Volumes bruts vs nettoyés</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={rowChartConfig}
                className="h-[320px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rowComparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="dataset" tick={{ fill: "var(--muted-foreground)" }} />
                    <YAxis tick={{ fill: "var(--muted-foreground)" }} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value) => numberFormatter.format(Number(value))}
                        />
                      }
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="brut" fill="var(--color-brut)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="nettoye" fill="var(--color-nettoye)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rétention vs variation des valeurs manquantes</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={retentionChartConfig}
                className="h-[320px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={retentionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="dataset" tick={{ fill: "var(--muted-foreground)" }} />
                    <YAxis yAxisId="left" tick={{ fill: "var(--muted-foreground)" }} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fill: "var(--muted-foreground)" }}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value, name) =>
                            name === "retention"
                              ? `${Number(value).toFixed(1)} %`
                              : `${numberFormatter.format(Number(value))} valeurs`
                          }
                        />
                      }
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar
                      yAxisId="left"
                      dataKey="retention"
                      fill="var(--color-retention)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      yAxisId="right"
                      dataKey="missing"
                      fill="var(--color-missing)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2 xl:col-span-1">
            <CardHeader>
              <CardTitle>Colonnes ajoutées / retirées</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={churnChartConfig}
                className="h-[320px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={columnChurnData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis type="number" tick={{ fill: "var(--muted-foreground)" }} />
                    <YAxis
                      type="category"
                      dataKey="dataset"
                      width={120}
                      tick={{ fill: "var(--muted-foreground)" }}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value) => `${numberFormatter.format(Number(value))} colonnes`}
                        />
                      }
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="ajoutees" fill="var(--color-ajoutees)" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="retirees" fill="var(--color-retirees)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {generatedAt ? (
        <Card>
          <CardHeader>
            <CardTitle>Dernière exécution</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {generatedAt.toLocaleString("fr-FR", {
              dateStyle: "full",
              timeStyle: "medium",
            })}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Suivi par dataset</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {audit.isLoading ? (
            <div className="h-32 animate-pulse rounded-md bg-muted" />
          ) : datasets.length ? (
            <table className="min-w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-2 py-2 text-left">Dataset</th>
                  <th className="px-2 py-2 text-right">Brut</th>
                  <th className="px-2 py-2 text-right">Nettoyé</th>
                  <th className="px-2 py-2 text-right">Rétention</th>
                  <th className="px-2 py-2 text-right">
                    Δ valeurs manquantes
                  </th>
                  <th className="px-2 py-2 text-right">Colonnes +/-</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {datasets.map((dataset) => (
                  <tr key={dataset.dataset}>
                    <td className="px-2 py-2 font-medium">
                      {dataset.dataset.replaceAll("_", " ")}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {numberFormatter.format(dataset.rows_raw ?? 0)}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {numberFormatter.format(dataset.rows_clean ?? 0)}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {percentFormatter.format(
                        (dataset.percent_retained ?? 0) / 100,
                      )}
                    </td>
                    <td
                      className={`px-2 py-2 text-right ${
                    (dataset.missing_values_reduction ?? 0) < 0
                          ? "text-destructive"
                          : "text-primary"
                      }`}
                    >
                      {numberFormatter.format(dataset.missing_values_reduction ?? 0)}
                    </td>
                    <td className="px-2 py-2 text-right text-muted-foreground">
                      +{dataset.columns_added?.length ?? 0} / -
                      {dataset.columns_removed?.length ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucun audit disponible. Exécutez le pipeline FastAPI pour générer
              data_cleaning_audit.json.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 2xl:grid-cols-2">
        {datasets.map((dataset) => (
          <Card key={dataset.dataset}>
            <CardHeader>
              <div className="space-y-1">
                <CardTitle className="text-lg capitalize">
                  {dataset.dataset.replaceAll("_", " ")}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Traçabilité complète des colonnes et transformations
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 text-sm">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <AuditMetric label="Lignes brutes" value={dataset.rows_raw} />
                <AuditMetric label="Lignes nettoyées" value={dataset.rows_clean} />
                <AuditMetric
                  label="Lignes supprimées"
                  value={
                    dataset.rows_removed_pct !== undefined
                      ? `${numberFormatter.format(dataset.rows_removed)} (${dataset.rows_removed_pct.toFixed(2)} %)`
                      : dataset.rows_removed
                  }
                  highlight={dataset.rows_removed > 0}
                />
                <AuditMetric
                  label="Rétention"
                  value={percentFormatter.format(
                    (dataset.percent_retained ?? 0) / 100,
                  )}
                />
                <AuditMetric
                  label="Valeurs manquantes (brut)"
                  value={dataset.missing_values_raw}
                />
                <AuditMetric
                  label="Valeurs manquantes (nettoyé)"
                  value={dataset.missing_values_clean}
                  highlight={
                    (dataset.missing_values_clean ?? 0) >
                    (dataset.missing_values_raw ?? 0)
                  }
                />
                <AuditMetric
                  label="Réduction des valeurs manquantes"
                  value={dataset.missing_values_reduction}
                  highlight={(dataset.missing_values_reduction ?? 0) < 0}
                />
                {dataset.crs_raw || dataset.crs_clean ? (
                  <AuditMetric
                    label="CRS (raw ➜ clean)"
                    value={`${dataset.crs_raw ?? "N.C."} ➜ ${dataset.crs_clean ?? "N.C."}`}
                  />
                ) : null}
                {dataset.invalid_geometries_fixed !== undefined ? (
                  <AuditMetric
                    label="Géométries corrigées"
                    value={dataset.invalid_geometries_fixed}
                  />
                ) : null}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <ColumnsPanel
                  title="Colonnes brutes"
                  values={dataset.columns_raw}
                />
                <ColumnsPanel
                  title="Colonnes clean"
                  values={dataset.columns_clean}
                />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <ColumnsPanel
                  title="Colonnes ajoutées"
                  values={dataset.columns_added}
                />
                <ColumnsPanel
                  title="Colonnes retirées"
                  values={dataset.columns_removed}
                />
              </div>

              {dataset.type_changes && Object.keys(dataset.type_changes).length ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Changements de type
                  </p>
                  <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                    <table className="w-full text-xs">
                      <thead className="text-muted-foreground">
                        <tr>
                          <th className="py-1 text-left">Colonne</th>
                          <th className="py-1 text-left">De</th>
                          <th className="py-1 text-left">Vers</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {Object.entries(dataset.type_changes).map(
                          ([column, change]) => (
                            <tr key={column}>
                              <td className="py-1 font-medium">{column}</td>
                              <td className="py-1 text-muted-foreground">
                                {change.from}
                              </td>
                              <td className="py-1">{change.to}</td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function AuditMetric({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number | string | undefined;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <p className="text-xs uppercase text-muted-foreground">{label}</p>
      <p
        className={`text-lg font-semibold ${highlight ? "text-destructive" : "text-foreground"}`}
      >
        {value ?? "—"}
      </p>
    </div>
  );
}

function ColumnsPanel({
  title,
  values,
}: {
  title: string;
  values?: string[];
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-muted-foreground">
        {title}
      </p>
      {values?.length ? (
        <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-border bg-card/70 p-3 text-xs text-foreground">
          <ul className="grid gap-1">
            {values.map((column) => (
              <li key={column} className="truncate">
                • {column}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Aucune donnée</p>
      )}
    </div>
  );
}
