"use client";

import { JSX, useMemo } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Layers as LayersIcon,
  Target,
  Trees,
  Users2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/StatCard";
import { useDataFetcher } from "@/components/ui/useDataFetcher";

type CsvRecord = Record<string, string>;

const API_BASE_URL = "http://localhost:8000/data";

const datasetUrls = {
  producers: `${API_BASE_URL}/synthese_coherence_producteurs.csv`,
  anomaliesTab: `${API_BASE_URL}/anomalies_coherence_tabulaire.csv`,
  overlaps: `${API_BASE_URL}/resume_chevauchements.csv`,
};

const numberFormatter = new Intl.NumberFormat("fr-FR");
const percentFormatter = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const fadeInUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

const parseNumericValue = (value?: string): number => {
  if (!value) return 0;
  const sanitized = value.replace(/[^\d,.-]/g, "").replace(",", ".");
  const parsed = Number(sanitized);
  return Number.isFinite(parsed) ? parsed : 0;
};

const sumByKeys = (rows: CsvRecord[], keys: string[]): number =>
  rows.reduce((acc, row) => {
    let valueForRow = 0;

    for (const key of keys) {
      if (row[key] !== undefined) {
        const numeric = parseNumericValue(row[key]);
        if (numeric > 0) {
          valueForRow = numeric;
          break;
        }
      }
    }

    return acc + valueForRow;
  }, 0);

export default function DashboardPage(): JSX.Element {
  const producersResponse = useDataFetcher<CsvRecord[]>({
    url: datasetUrls.producers,
  });
  const anomaliesResponse = useDataFetcher<CsvRecord[]>({
    url: datasetUrls.anomaliesTab,
  });
  const overlapsResponse = useDataFetcher<CsvRecord[]>({
    url: datasetUrls.overlaps,
  });

  const producerRows = useMemo(
    () => producersResponse.data ?? [],
    [producersResponse.data],
  );
  const anomalyRows = useMemo(
    () => anomaliesResponse.data ?? [],
    [anomaliesResponse.data],
  );
  const overlapRows = useMemo(
    () => overlapsResponse.data ?? [],
    [overlapsResponse.data],
  );

  const totalProducers = useMemo(() => {
    if (!producerRows.length) return 0;
    const keys = [
      "producer_id",
      "producteur_id",
      "code_producteur",
      "code",
      "id",
      "cooperative",
    ];
    const unique = new Set(
      producerRows
        .map((row) => {
          for (const key of keys) {
            if (row[key]) {
              return row[key]?.trim();
            }
          }
          return null;
        })
        .filter(Boolean),
    );
    return unique.size || producerRows.length;
  }, [producerRows]);

  const totalPlantations = useMemo(() => {
    if (!producerRows.length) return 0;
    const sum =
      sumByKeys(producerRows, [
        "total_plantations",
        "plantations",
        "nb_plantations",
        "parcelles",
        "total_parcelles",
      ]) || producerRows.length;
    return Math.round(sum);
  }, [producerRows]);

  const coverageRate = useMemo(() => {
    if (!producerRows.length) return 0;
    const keys = [
      "taux_couverture",
      "taux_couverture_geo",
      "coverage_rate",
      "couverture",
    ];
    const values = producerRows
      .map((row) => {
        for (const key of keys) {
          if (row[key]) {
            return parseNumericValue(row[key]);
          }
        }
        return 0;
      })
      .filter((value) => value > 0);

    if (!values.length) return 0;
    const average =
      values.reduce((acc, value) => acc + value, 0) / values.length;
    return Math.min(average, 100);
  }, [producerRows]);

  const totalAnomalies = anomalyRows.length;
  const totalOverlaps = overlapRows.length;

  const anomaliesByType = useMemo(() => {
    if (!anomalyRows.length) {
      return [];
    }

    const counter = anomalyRows.reduce<Record<string, number>>(
      (acc, row) => {
        const label =
          row.type_anomalie ||
          row.type ||
          row.anomaly_type ||
          "Non classée";
        acc[label] = (acc[label] ?? 0) + 1;
        return acc;
      },
      {},
    );

    return Object.entries(counter)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [anomalyRows]);

  const stats = [
    {
      title: "Producteurs",
      value: numberFormatter.format(totalProducers),
      description: "coop_producteurs_clean",
      icon: <Users2 className="h-4 w-4 text-muted-foreground" />,
      loading: producersResponse.loading,
      error: producersResponse.error,
    },
    {
      title: "Plantations",
      value: numberFormatter.format(totalPlantations),
      description: "coop_plantations_clean",
      icon: <Trees className="h-4 w-4 text-muted-foreground" />,
      loading: producersResponse.loading,
      error: producersResponse.error,
    },
    {
      title: "Couverture géo",
      value: percentFormatter.format((coverageRate || 0) / 100),
      description: "synthese_coherence_producteurs.csv",
      icon: <Target className="h-4 w-4 text-muted-foreground" />,
      loading: producersResponse.loading,
      error: producersResponse.error,
    },
    {
      title: "Anomalies tabulaires",
      value: numberFormatter.format(totalAnomalies),
      description: "anomalies_coherence_tabulaire.csv",
      icon: <AlertTriangle className="h-4 w-4 text-muted-foreground" />,
      loading: anomaliesResponse.loading,
      error: anomaliesResponse.error,
    },
    {
      title: "Chevauchements",
      value: numberFormatter.format(totalOverlaps),
      description: "resume_chevauchements.csv",
      icon: <LayersIcon className="h-4 w-4 text-muted-foreground" />,
      loading: overlapsResponse.loading,
      error: overlapsResponse.error,
    },
  ];

  const feeds = [
    {
      name: "Producteurs",
      file: "synthese_coherence_producteurs.csv",
      state: producersResponse,
    },
    {
      name: "Anomalies tabulaires",
      file: "anomalies_coherence_tabulaire.csv",
      state: anomaliesResponse,
    },
    {
      name: "Chevauchements",
      file: "resume_chevauchements.csv",
      state: overlapsResponse,
    },
  ];

  return (
    <div className="space-y-6">
      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.5 }}
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5"
      >
        {stats.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </motion.section>

      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.1 }}
        className="grid gap-6 xl:grid-cols-3"
      >
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Répartition des anomalies (Top 6)</CardTitle>
          </CardHeader>
          <CardContent className="h-[360px]">
            {anomaliesResponse.loading ? (
              <div className="h-full w-full animate-pulse rounded-lg bg-muted" />
            ) : anomaliesByType.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={anomaliesByType} className="text-muted-foreground">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="currentColor"
                    className="text-border/70"
                  />
                  <XAxis
                    dataKey="label"
                    className="text-muted-foreground"
                    tick={{ fill: "currentColor" }}
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    angle={-10}
                    height={70}
                  />
                  <YAxis
                    className="text-muted-foreground"
                    tick={{ fill: "currentColor" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    formatter={(value: number, name) => [
                      numberFormatter.format(value),
                      name === "count" ? "Anomalies" : name,
                    ]}
                  />
                  <Bar
                    dataKey="count"
                    fill="var(--color-primary)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-md border border-dashed border-muted-foreground/30 text-sm text-muted-foreground">
                Aucune anomalie détectée pour l’instant.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Flux FastAPI</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Statut en direct des fichiers exposés via FastAPI. Les données sont
              rafraîchies automatiquement toutes les 30 secondes.
            </p>
            <ul className="space-y-3">
              {feeds.map(({ name, file, state }) => {
                const rowCount = state.data?.length ?? 0;
                const statusLabel = state.loading
                  ? "Chargement..."
                  : state.error
                    ? "Erreur de lecture"
                    : `${numberFormatter.format(rowCount)} lignes`;
                return (
                  <li
                    key={file}
                    className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium">{name}</p>
                      <p className="text-xs text-muted-foreground">{file}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold ${state.error ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      {statusLabel}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </motion.section>
    </div>
  );
}
