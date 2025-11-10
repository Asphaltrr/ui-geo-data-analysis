"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  Database,
  Factory,
  Layers,
  Target,
  Users2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ParcelleMap } from "@/components/map/ParcelleMap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/StatCard";
import { useDisplayData } from "@/hooks/useDisplayData";

type GlobalStats = {
  total_producteurs: number;
  total_plantations: number;
  total_anomalies: number;
  taux_anomalies_surface: number;
  nb_chevauchements: number;
  date_generation?: string;
};

type ResumeAnomaliesEntry = {
  timestamp: string;
  nb_anomalies_surface: number;
  nb_doublons_producteurs: number;
  nb_doublons_parcelles: number;
  nb_chevauchements: number;
};

type CoopSummary = {
  cooperative: string;
  nb_producteurs: number;
  couverture_moyenne: number;
  taux_anomalies_moyen: number;
  ecart_surface_moyen_ha: number;
};

type ReportMetadata = {
  date_execution: string;
  scripts_executed: string[];
};

type MetaScript = {
  script: string;
  timestamp: string;
  nb_producteurs: number;
  nb_cooperatives: number;
  taux_anomalies_moyen_global: number;
};

type CoopProducer = {
  code_producteur: string;
  nb_plantations_total: number;
  nb_anomalies: number;
  taux_couverture_geo: number;
  taux_anomalies: number;
  cooperative: string;
};

type SurfaceAnomaly = {
  code_plantation: string;
  code_producteur: string | number;
  cooperative: string;
  superficie_cacao_ha: number;
  surface_calculee_ha: number;
  ecart_surface_pct: number;
};

type DuplicateProducer = {
  code_producteur: string;
  nb_occurrences: number;
  cooperative?: string;
};

type DuplicateParcel = {
  id_parcelle: string;
  nb_occurrences: number;
  code_producteur?: string;
};

type ChevauchementFeature = {
  type: "Feature";
  properties: {
    id_1?: string;
    id_2?: string;
    pourcentage_chevauchement?: number;
  };
};

type ChevauchementGeoJson = {
  type: "FeatureCollection";
  features: ChevauchementFeature[];
};

type DataCleaningDataset = {
  dataset: string;
  rows_raw: number;
  rows_clean: number;
  rows_removed: number;
  percent_retained: number;
  missing_values_raw?: number;
  missing_values_clean?: number;
  missing_reduction?: number;
  columns_added?: string[];
  columns_removed?: string[];
};

type DataCleaningAudit = {
  timestamp: string;
  datasets: DataCleaningDataset[];
};

const numberFormatter = new Intl.NumberFormat("fr-FR");
const percentFormatter = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});
const dateTimeFormatter = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short",
});

const fadeInUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

const PARCELLES_GEOJSON_PATH = "data/clean/parcelles_clean.geojson";

export default function DashboardPage(): React.ReactNode {
  const globalStatsResponse = useDisplayData<GlobalStats>("global_stats");
  const resumeResponse = useDisplayData<ResumeAnomaliesEntry[]>("resume_anomalies");
  const coopResponse = useDisplayData<CoopSummary[]>("synthese_coherence_coop");
  const reportResponse = useDisplayData<ReportMetadata>("report_metadata");
  const scriptResponse = useDisplayData<MetaScript>("meta_script_9");
  const producerResponse =
    useDisplayData<CoopProducer[]>("synthese_coherence_producteurs");
  const surfaceAnomaliesResponse =
    useDisplayData<SurfaceAnomaly[]>("anomalies_surface");
  const duplicateProducersResponse =
    useDisplayData<DuplicateProducer[]>("doublons_producteurs");
  const duplicateParcelsResponse =
    useDisplayData<DuplicateParcel[]>("doublons_parcelles");
  const overlapsResponse =
    useDisplayData<ChevauchementGeoJson>("chevauchements_parcelles");
  const cleaningAuditResponse =
    useDisplayData<DataCleaningAudit>("data_cleaning_audit");

  const lastGeneration = useMemo(() => {
    const iso = globalStatsResponse.data?.date_generation;
    if (!iso) return null;
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
      return iso;
    }
    return dateTimeFormatter.format(parsed);
  }, [globalStatsResponse.data?.date_generation]);

  const stats = [
    {
      title: "Producteurs",
      value: globalStatsResponse.data
        ? numberFormatter.format(globalStatsResponse.data.total_producteurs)
        : "—",
      description: "global_stats.total_producteurs",
      icon: <Users2 className="h-4 w-4 text-muted-foreground" />,
      loading: globalStatsResponse.loading,
  error: globalStatsResponse.errorMessage,
    },
    {
      title: "Plantations",
      value: globalStatsResponse.data
        ? numberFormatter.format(globalStatsResponse.data.total_plantations)
        : "—",
      description: "global_stats.total_plantations",
      icon: <Factory className="h-4 w-4 text-muted-foreground" />,
      loading: globalStatsResponse.loading,
  error: globalStatsResponse.errorMessage,
    },
    {
      title: "Anomalies recensées",
      value: globalStatsResponse.data
        ? numberFormatter.format(globalStatsResponse.data.total_anomalies)
        : "—",
      description: "global_stats.total_anomalies",
      icon: <AlertTriangle className="h-4 w-4 text-muted-foreground" />,
      loading: globalStatsResponse.loading,
  error: globalStatsResponse.errorMessage,
    },
    {
      title: "Taux anomalies surface",
      value: globalStatsResponse.data
        ? percentFormatter.format(
            (globalStatsResponse.data.taux_anomalies_surface ?? 0) / 100,
          )
        : "—",
      description: "global_stats.taux_anomalies_surface",
      icon: <Target className="h-4 w-4 text-muted-foreground" />,
      loading: globalStatsResponse.loading,
  error: globalStatsResponse.errorMessage,
    },
    {
      title: "Chevauchements",
      value: globalStatsResponse.data
        ? numberFormatter.format(globalStatsResponse.data.nb_chevauchements)
        : "—",
      description: "global_stats.nb_chevauchements",
      icon: <Layers className="h-4 w-4 text-muted-foreground" />,
      loading: globalStatsResponse.loading,
  error: globalStatsResponse.errorMessage,
    },
  ];

  const resumeEntries = useMemo(
    () => resumeResponse.data ?? [],
    [resumeResponse.data],
  );

  const anomalyCategories = useMemo(() => {
    const snapshot = resumeEntries.at(-1);
    if (!snapshot) return [];
    return [
      {
        label: "Anomalies surface",
        value: Number(snapshot.nb_anomalies_surface ?? 0),
      },
      {
        label: "Doublons producteurs",
        value: Number(snapshot.nb_doublons_producteurs ?? 0),
      },
      {
        label: "Doublons parcelles",
        value: Number(snapshot.nb_doublons_parcelles ?? 0),
      },
      {
        label: "Chevauchements",
        value: Number(snapshot.nb_chevauchements ?? 0),
      },
    ];
  }, [resumeEntries]);

  const topCoops = useMemo(() => {
    const coops = coopResponse.data ?? [];
    return [...coops]
      .sort((a, b) => b.taux_anomalies_moyen - a.taux_anomalies_moyen)
      .slice(0, 5);
  }, [coopResponse.data]);

  const topProducers = useMemo(() => {
    const producers = producerResponse.data ?? [];
    return [...producers]
      .sort((a, b) => (b.nb_anomalies ?? 0) - (a.nb_anomalies ?? 0))
      .slice(0, 6);
  }, [producerResponse.data]);

  const topSurfaceAnomalies = useMemo(() => {
    const anomalies = surfaceAnomaliesResponse.data ?? [];
    return [...anomalies]
      .sort(
        (a, b) =>
          Math.abs(b.ecart_surface_pct ?? 0) - Math.abs(a.ecart_surface_pct ?? 0),
      )
      .slice(0, 6);
  }, [surfaceAnomaliesResponse.data]);

  const duplicateProducerCount = duplicateProducersResponse.data?.length ?? 0;
  const duplicateParcelCount = duplicateParcelsResponse.data?.length ?? 0;
  const overlapCount = overlapsResponse.data?.features?.length ?? 0;

  const cleaningDatasets = useMemo(
    () => cleaningAuditResponse.data?.datasets ?? [],
    [cleaningAuditResponse.data?.datasets],
  );

  const topOverlaps = useMemo(() => {
    const overlaps = overlapsResponse.data?.features ?? [];
    return overlaps
      .map((feature) => ({
        id_1: feature.properties?.id_1 ?? "N.C.",
        id_2: feature.properties?.id_2 ?? "N.C.",
        pourcentage_chevauchement:
          feature.properties?.pourcentage_chevauchement ?? 0,
      }))
      .sort(
        (a, b) =>
          (b.pourcentage_chevauchement ?? 0) -
          (a.pourcentage_chevauchement ?? 0),
      )
      .slice(0, 5);
  }, [overlapsResponse.data]);

  const feeds = [
    { name: "global_stats", response: globalStatsResponse },
    { name: "resume_anomalies", response: resumeResponse },
    { name: "synthese_coherence_coop", response: coopResponse },
    { name: "report_metadata", response: reportResponse },
    { name: "meta_script_9", response: scriptResponse },
    { name: "synthese_coherence_producteurs", response: producerResponse },
    { name: "anomalies_surface", response: surfaceAnomaliesResponse },
    { name: "doublons_producteurs", response: duplicateProducersResponse },
    { name: "doublons_parcelles", response: duplicateParcelsResponse },
    { name: "chevauchements_parcelles", response: overlapsResponse },
    { name: "data_cleaning_audit", response: cleaningAuditResponse },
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

      {lastGeneration ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <CalendarClock className="h-4 w-4" />
          Dernière génération FastAPI&nbsp;:{" "}
          <span className="font-medium text-primary">{lastGeneration}</span>
        </div>
      ) : null}

      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.1 }}
        className="grid gap-6 xl:grid-cols-3"
      >
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Répartition des anomalies</CardTitle>
          </CardHeader>
          <CardContent className="h-[360px]">
            {resumeResponse.loading ? (
              <div className="h-full w-full animate-pulse rounded-lg bg-muted" />
            ) : anomalyCategories.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={anomalyCategories} className="text-muted-foreground">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="currentColor"
                    className="text-border/60"
                  />
                  <XAxis
                    dataKey="label"
                    className="text-muted-foreground"
                    tick={{ fill: "currentColor" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    className="text-muted-foreground"
                    tick={{ fill: "currentColor" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--color-muted)" }}
                    contentStyle={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-foreground)",
                    }}
                    formatter={(value: number) => numberFormatter.format(value)}
                  />
                  <Bar dataKey="value" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-md border border-dashed border-muted-foreground/30 text-sm text-muted-foreground">
                Aucun indicateur d’anomalies disponible.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Flux API surveillés</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 max-h-96 overflow-auto">
            <p className="text-sm text-muted-foreground">
              Chaque flux provient de <code className="font-mono text-xs">/display/by-key</code>
              . Les données sont rechargées automatiquement.
            </p>
            <ul className="space-y-3">
              {feeds.map(({ name, response }) => {
                const rowCount = Array.isArray(response.data)
                  ? response.data.length
                  : response.data
                    ? 1
                    : 0;
                const label = response.loading
                  ? "Chargement…"
                  : response.error
                    ? "Erreur"
                    : `${numberFormatter.format(rowCount)} élément${rowCount > 1 ? "s" : ""}`;
                return (
                  <li
                    key={name}
                    className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{name}</span>
                      <span className="text-xs text-muted-foreground">
                        {response.endpoint.replace(/^https?:\/\//, "")}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold ${response.error ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </motion.section>

      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.2 }}
        className="grid gap-6 lg:grid-cols-2"
      >
        <Card>
          <CardHeader>
            <CardTitle>Audit nettoyage des datasets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {cleaningAuditResponse.loading ? (
              <div className="h-48 w-full animate-pulse rounded-md bg-muted" />
            ) : cleaningDatasets.length ? (
              <ul className="space-y-3">
                {cleaningDatasets.map((dataset) => {
                  const retention = dataset.percent_retained ?? 0;
                  const missingDelta = dataset.missing_reduction ?? 0;
                  return (
                    <li
                      key={dataset.dataset}
                      className="rounded-md border border-border p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{dataset.dataset}</span>
                        <span className="text-xs text-primary">
                          {percentFormatter.format(retention / 100)} retenu
                        </span>
                      </div>
                      <div className="mt-2 grid gap-1 text-xs text-muted-foreground">
                        <span>
                          Lignes:{" "}
                          <span className="font-medium text-foreground">
                            {numberFormatter.format(dataset.rows_clean)}
                          </span>{" "}
                          / {numberFormatter.format(dataset.rows_raw)}
                        </span>
                        <span>
                          Variations manquantes:{" "}
                          <span
                            className={`font-medium ${missingDelta < 0 ? "text-destructive" : "text-primary"}`}
                          >
                            {numberFormatter.format(missingDelta)}
                          </span>
                        </span>
                        <span>
                          Colonnes ajoutées:{" "}
                          <span className="font-medium text-foreground">
                            {dataset.columns_added?.length ?? 0}
                          </span>{" "}
                          | retirées:{" "}
                          <span className="font-medium text-foreground">
                            {dataset.columns_removed?.length ?? 0}
                          </span>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                Aucun audit disponible pour le moment.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Producteurs à surveiller</CardTitle>
          </CardHeader>
          <CardContent>
            {producerResponse.loading ? (
              <div className="h-48 w-full animate-pulse rounded-md bg-muted" />
            ) : topProducers.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-2 py-2">Producteur</th>
                      <th className="px-2 py-2">Coop</th>
                      <th className="px-2 py-2">Anomalies</th>
                      <th className="px-2 py-2">Taux</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {topProducers.map((producer) => (
                      <tr key={producer.code_producteur}>
                        <td className="px-2 py-2 font-medium">
                          {producer.code_producteur}
                        </td>
                        <td className="px-2 py-2">{producer.cooperative}</td>
                        <td className="px-2 py-2 text-primary">
                          {numberFormatter.format(producer.nb_anomalies ?? 0)}
                        </td>
                        <td className="px-2 py-2">
                          {percentFormatter.format(
                            (producer.taux_anomalies ?? 0) / 100,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                synthese_coherence_producteurs ne contient pas encore de lignes.
              </p>
            )}
          </CardContent>
        </Card>
      </motion.section>

      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.25 }}
        className="grid gap-6 xl:grid-cols-3"
      >
        <Card className="xl:col-span-1">
          <CardHeader>
            <CardTitle>Anomalies de surface (Top 6)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {surfaceAnomaliesResponse.loading ? (
              <div className="h-48 w-full animate-pulse rounded-md bg-muted" />
            ) : topSurfaceAnomalies.length ? (
              <ul className="space-y-2 text-sm">
                {topSurfaceAnomalies.map((anomaly) => {
                  const deviation = anomaly.ecart_surface_pct ?? 0;
                  const deviationLabel = `${deviation.toFixed(1)}%`;
                  const deviationClass =
                    deviation >= 0 ? "text-primary" : "text-destructive";
                  return (
                    <li
                      key={anomaly.code_plantation}
                      className="rounded-md border border-border p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          {anomaly.code_plantation}
                        </span>
                        <span className={`text-xs font-semibold ${deviationClass}`}>
                          {deviationLabel}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Producteur {anomaly.code_producteur} · Coop{" "}
                        {anomaly.cooperative}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                anomalies_surface ne remonte aucune anomalie.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Doublons détectés</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {duplicateProducersResponse.loading ||
            duplicateParcelsResponse.loading ? (
              <div className="h-32 w-full animate-pulse rounded-md bg-muted" />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-md border border-border p-4">
                  <p className="text-xs uppercase text-muted-foreground">
                    Producteurs
                  </p>
                  <p className="text-3xl font-semibold text-primary">
                    {numberFormatter.format(duplicateProducerCount)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    doublons_producteurs
                  </p>
                </div>
                <div className="rounded-md border border-border p-4">
                  <p className="text-xs uppercase text-muted-foreground">
                    Parcelles
                  </p>
                  <p className="text-3xl font-semibold text-primary">
                    {numberFormatter.format(duplicateParcelCount)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    doublons_parcelles
                  </p>
                </div>
              </div>
            )}
            {duplicateProducersResponse.data?.length ? (
              <p className="text-xs text-muted-foreground">
                Exemple: {duplicateProducersResponse.data[0].code_producteur} (
                {duplicateProducersResponse.data[0].nb_occurrences} entrées)
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Chevauchements identifiés</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {overlapsResponse.loading ? (
              <div className="h-48 w-full animate-pulse rounded-md bg-muted" />
            ) : topOverlaps.length ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Total détecté:{" "}
                  <span className="font-semibold text-primary">
                    {numberFormatter.format(overlapCount)}
                  </span>
                </p>
                <ul className="space-y-2 text-sm">
                  {topOverlaps.map((overlap) => (
                    <li
                      key={`${overlap.id_1}-${overlap.id_2}`}
                      className="rounded-md border border-border p-3"
                    >
                      <p className="font-medium">
                        {overlap.id_1} ↔ {overlap.id_2}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Chevauchement{" "}
                        <span className="font-semibold text-primary">
                          {percentFormatter.format(
                            (overlap.pourcentage_chevauchement ?? 0) / 100,
                          )}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucun chevauchement enregistré.
              </p>
            )}
          </CardContent>
        </Card>
      </motion.section>
      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.15 }}
        className="grid gap-6 lg:grid-cols-2"
      >
        <Card>
          <CardHeader>
            <CardTitle>Top coopératives (taux d’anomalies)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {coopResponse.loading ? (
              <div className="h-48 w-full animate-pulse rounded-md bg-muted" />
            ) : topCoops.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-2 py-2">Coopérative</th>
                      <th className="px-2 py-2">Producteurs</th>
                      <th className="px-2 py-2">Couverture</th>
                      <th className="px-2 py-2">Taux anomalies</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {topCoops.map((coop) => (
                      <tr key={coop.cooperative}>
                        <td className="px-2 py-2 font-medium">{coop.cooperative}</td>
                        <td className="px-2 py-2">
                          {numberFormatter.format(coop.nb_producteurs)}
                        </td>
                        <td className="px-2 py-2">
                          {percentFormatter.format(coop.couverture_moyenne / 100)}
                        </td>
                        <td className="px-2 py-2 text-primary">
                          {percentFormatter.format(coop.taux_anomalies_moyen / 100)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucun résumé de coopérative disponible dans synthese_coherence_coop.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Métadonnées pipeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="rounded-md border border-border p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Database className="h-4 w-4" />
                <span>report_metadata</span>
              </div>
              {reportResponse.loading ? (
                <div className="mt-2 h-16 w-full animate-pulse rounded bg-muted" />
              ) : reportResponse.data ? (
                <>
                  <p className="mt-2 text-sm">
                    Exécution:{" "}
                    <span className="font-medium text-primary">
                      {dateTimeFormatter.format(
                        new Date(reportResponse.data.date_execution),
                      )}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Scripts exécutés&nbsp;:
                  </p>
                  {reportResponse.data.scripts_executed?.length ? (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {reportResponse.data.scripts_executed.map((script) => (
                        <span
                          key={script}
                          className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
                        >
                          {script}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Aucun script déclaré.
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-muted-foreground">
                  report_metadata ne contient pas encore de données.
                </p>
              )}
            </div>

            <div className="rounded-md border border-border p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Activity className="h-4 w-4" />
                <span>{scriptResponse.data?.script ?? "meta_script_9"}</span>
              </div>
              {scriptResponse.loading ? (
                <div className="mt-2 h-16 w-full animate-pulse rounded bg-muted" />
              ) : scriptResponse.data ? (
                <ul className="mt-2 space-y-1 text-sm">
                  <li>
                    Producteurs traités&nbsp;:{" "}
                    <span className="font-medium text-primary">
                      {numberFormatter.format(scriptResponse.data.nb_producteurs)}
                    </span>
                  </li>
                  <li>
                    Coopératives&nbsp;:{" "}
                    <span className="font-medium text-primary">
                      {numberFormatter.format(scriptResponse.data.nb_cooperatives)}
                    </span>
                  </li>
                  <li>
                    Taux anomalies global&nbsp;:{" "}
                    <span className="font-medium text-primary">
                      {percentFormatter.format(
                        scriptResponse.data.taux_anomalies_moyen_global / 100,
                      )}
                    </span>
                  </li>
                </ul>
              ) : (
                <p className="mt-2 text-muted-foreground">
                  meta_script_9 n’a pas encore renvoyé d’information.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.section>

      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.3 }}
        className="grid gap-6"
      >
        <Card>
          <CardHeader>
            <CardTitle>Cartographie des parcelles nettoyées</CardTitle>
            <p className="text-sm text-muted-foreground">
              Source&nbsp;: {PARCELLES_GEOJSON_PATH} (FastAPI /data)
            </p>
          </CardHeader>
          <CardContent>
            <ParcelleMap geojsonPath={PARCELLES_GEOJSON_PATH} height={520} />
          </CardContent>
        </Card>
      </motion.section>
    </div>
  );
}
