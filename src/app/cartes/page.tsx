"use client";

import { useMemo, useState } from "react";
import type { Feature, FeatureCollection, Point } from "geojson";
import { motion } from "framer-motion";

import { MapView, type MapViewData } from "@/app/cartes/MapView";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useApiResource } from "@/hooks/useApiResource";
import { useDisplayData } from "@/hooks/useDisplayData";

type ProducerRecord = {
  code_producteur?: string;
  code_plantation?: string;
  cooperative?: string;
  taux_anomalies?: number;
  taux_couverture_geo?: number;
  latitude?: number | string;
  longitude?: number | string;
  lat?: number | string;
  lon?: number | string;
  lat_dd?: number | string;
  long_dd?: number | string;
  [key: string]: unknown;
};

type LayerVisibility = {
  clean: boolean;
  raw: boolean;
  anomalies: boolean;
  duplicates: boolean;
  overlaps: boolean;
  producers: boolean;
  forests: boolean;
};

const legendItems = [
  { color: "#2ECC71", label: "Parcelles clean" },
  { color: "#95A5A6", label: "Parcelles brutes" },
  { color: "#E74C3C", label: "Anomalies de surface" },
  { color: "#F1C40F", label: "Doublons" },
  { color: "#9B59B6", label: "Chevauchements" },
  { color: "#3498DB", label: "Producteurs" },
  { color: "#145A32", label: "Forêts classées" },
];

const diagnosticVisibility: LayerVisibility = {
  clean: true,
  raw: true,
  anomalies: true,
  duplicates: true,
  overlaps: true,
  producers: true,
  forests: false,
};

const finalVisibility: LayerVisibility = {
  clean: true,
  raw: false,
  anomalies: false,
  duplicates: false,
  overlaps: false,
  producers: true,
  forests: false,
};

const fadeInUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

const GEOJSON_PATHS = {
  clean: "data/clean/parcelles_clean.geojson",
  raw: "data/raw/parcelles.geojson",
};

const ALL_COOPS_VALUE = "__ALL_COOPS__";

export default function CartographyPage(): React.ReactNode {
  const cleanParcels = useApiResource<FeatureCollection>(GEOJSON_PATHS.clean);
  const rawParcels = useApiResource<FeatureCollection>(GEOJSON_PATHS.raw);
  const anomalies = useDisplayData<FeatureCollection>("anomalies_surface");
  const duplicates = useDisplayData<FeatureCollection>("doublons_parcelles");
  const overlaps = useDisplayData<FeatureCollection>("chevauchements_parcelles");
  const producersResponse =
    useDisplayData<ProducerRecord[]>("synthese_coherence_producteurs");

  const [mode, setMode] = useState<"diagnostic" | "final">("diagnostic");
  const [layerVisibility, setLayerVisibility] =
    useState<LayerVisibility>(diagnosticVisibility);
  const [selectedCoop, setSelectedCoop] = useState<string>(ALL_COOPS_VALUE);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);
  const [focusPoint, setFocusPoint] = useState<[number, number] | null>(null);
  const [highlightCode, setHighlightCode] = useState<string | null>(null);
  const [anomalyThreshold, setAnomalyThreshold] = useState<number>(0);

  const producerOptions = useMemo(() => {
    const rows = producersResponse.data ?? [];
    const set = new Set(
      rows
        .map((row) => row.cooperative)
        .filter((value): value is string => Boolean(value)),
    );
    return Array.from(set).sort();
  }, [producersResponse.data]);

  const producerPoints = useMemo(() => {
    const rows = producersResponse.data ?? [];
    const features: Feature<Point>[] = rows
      .map((row) => {
        const latValue =
          row.latitude ?? row.lat ?? row.lat_dd ?? (row as Record<string, unknown>).Latitude;
        const lonValue =
          row.longitude ?? row.lon ?? row.long_dd ?? (row as Record<string, unknown>).Longitude;
        const latitude = parseFloat(String(latValue ?? ""));
        const longitude = parseFloat(String(lonValue ?? ""));

        if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
          return null;
        }

        return {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [longitude, latitude],
          },
          properties: row,
        } satisfies Feature<Point>;
      })
      .filter(Boolean) as Feature<Point>[];

    return features.length
      ? ({
          type: "FeatureCollection",
          features,
        } satisfies FeatureCollection<Point>)
      : null;
  }, [producersResponse.data]);

  const filteredProducers = useMemo(() => {
    if (!producerPoints) {
      return null;
    }
    return {
      type: "FeatureCollection",
      features: producerPoints.features.filter((feature) => {
        const props = feature.properties ?? {};
        const anomaliesValue = Number(props.taux_anomalies ?? 0);
        const coopMatches =
          selectedCoop === ALL_COOPS_VALUE ||
          (props.cooperative &&
            String(props.cooperative).toLowerCase() ===
              selectedCoop.toLowerCase());
        return coopMatches && anomaliesValue >= anomalyThreshold;
      }),
    } as FeatureCollection<Point>;
  }, [anomalyThreshold, producerPoints, selectedCoop]);

  const filterFeatureCollection = (
    collection: FeatureCollection | null,
    coop: string,
  ): FeatureCollection | null => {
    if (!collection) return null;
    if (coop === ALL_COOPS_VALUE) return collection;
    return {
      type: "FeatureCollection",
      features: collection.features.filter((feature) => {
        const coopValue = String(feature.properties?.cooperative ?? "");
        return coopValue.toLowerCase() === coop.toLowerCase();
      }),
    };
  };

  const mapData: MapViewData = {
    clean: filterFeatureCollection(cleanParcels.data ?? null, selectedCoop),
    raw: filterFeatureCollection(rawParcels.data ?? null, selectedCoop),
    anomalies: filterFeatureCollection(anomalies.data ?? null, selectedCoop),
    duplicates: filterFeatureCollection(duplicates.data ?? null, selectedCoop),
    overlaps: filterFeatureCollection(overlaps.data ?? null, selectedCoop),
    producers: filteredProducers,
    forests: null,
  };

  const handleModeChange = (nextMode: "diagnostic" | "final") => {
    setMode(nextMode);
    setLayerVisibility(
      nextMode === "diagnostic" ? diagnosticVisibility : finalVisibility,
    );
  };

  const toggleLayer = (layer: keyof LayerVisibility) => {
    setLayerVisibility((prev) => ({
      ...prev,
      [layer]: !prev[layer],
    }));
  };

  const handleSearch = () => {
    setSearchFeedback(null);
    setFocusPoint(null);
    setHighlightCode(null);

    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      setSearchFeedback("Entrez un code producteur ou plantation.");
      return;
    }

    const rows = producersResponse.data ?? [];
    const match = rows.find((row) => {
      const codesToCheck = [
        row.code_producteur,
        row.code_plantation,
        (row as Record<string, unknown>).code,
      ].filter(Boolean);

      return codesToCheck.some(
        (value) => value && String(value).toLowerCase() === term,
      );
    });

    if (match) {
      const latValue =
        match.latitude ?? match.lat ?? match.lat_dd ?? (match as Record<string, unknown>).Latitude;
      const lonValue =
        match.longitude ?? match.lon ?? match.long_dd ?? (match as Record<string, unknown>).Longitude;
      const latitude = parseFloat(String(latValue ?? ""));
      const longitude = parseFloat(String(lonValue ?? ""));

      if (!Number.isNaN(latitude) && !Number.isNaN(longitude)) {
        setFocusPoint([latitude, longitude]);
        setHighlightCode(
          match.code_producteur ??
            match.code_plantation ??
            String(match.code_producteur ?? ""),
        );
        setSearchFeedback(null);
        return;
      }
    }

    setSearchFeedback("Aucun producteur ou parcelle trouvé pour ce code.");
  };

  return (
    <div className="space-y-6">
      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.4 }}
        className="flex flex-wrap items-center gap-3"
      >
        <Button
          variant={mode === "final" ? "default" : "outline"}
          onClick={() => handleModeChange("final")}
        >
          Mode Final
        </Button>
        <Button
          variant={mode === "diagnostic" ? "default" : "outline"}
          onClick={() => handleModeChange("diagnostic")}
        >
          Mode Diagnostic
        </Button>
        <div className="text-sm text-muted-foreground">
          {mode === "final"
            ? "Affiche uniquement les données validées."
            : "Affiche toutes les couches de contrôle qualité."}
        </div>
      </motion.section>

      <motion.section
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]"
      >
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Cartographie diagnostic</CardTitle>
            </CardHeader>
            <CardContent>
              <MapView
                data={mapData}
                layerVisibility={layerVisibility}
                legendItems={legendItems}
                focusPoint={focusPoint}
                highlightCode={highlightCode}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Légende & modes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-muted-foreground">
                Mode Final : parcelles clean + producteurs (vue opérationnelle).
              </p>
              <p className="text-muted-foreground">
                Mode Diagnostic : ajoute anomalies, doublons, chevauchements et
                parcelles brutes pour comparer les jeux de données.
              </p>
              <p className="text-muted-foreground">
                Utilisez les cases à cocher pour affiner manuellement les
                couches visibles, le LayerControl de la carte permet également
                d’activer/désactiver les couches en direct.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Paramètres d’analyse</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 text-sm">
            <div className="space-y-2">
              <label className="text-xs uppercase text-muted-foreground">
                Rechercher un producteur / une parcelle
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                  placeholder="Ex: 1030010001"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
                <Button type="button" onClick={handleSearch}>
                  Rechercher
                </Button>
              </div>
              {searchFeedback ? (
                <p className="text-xs text-muted-foreground">{searchFeedback}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase text-muted-foreground">
                Filtrer par coopérative
              </label>
              <Select value={selectedCoop} onValueChange={setSelectedCoop}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Toutes les coopératives" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_COOPS_VALUE}>
                    Toutes les coopératives
                  </SelectItem>
                  {producerOptions.map((coop) => (
                    <SelectItem key={coop} value={coop}>
                      {coop}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="flex items-center justify-between text-xs uppercase text-muted-foreground">
                <span>Seuil de taux d’anomalies (%)</span>
                <span className="text-foreground">
                  {anomalyThreshold.toFixed(0)}%
                </span>
              </label>
              <Slider
                min={0}
                max={100}
                step={5}
                value={[anomalyThreshold]}
                onValueChange={(value) => setAnomalyThreshold(value[0] ?? 0)}
              />
              <p className="text-xs text-muted-foreground">
                Affiche uniquement les producteurs dont le taux d’anomalies est
                supérieur au seuil sélectionné.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase text-muted-foreground">
                Couches disponibles
              </p>
              <div className="space-y-2">
                {(
                  [
                    ["clean", "Parcelles clean"],
                    ["raw", "Parcelles brutes"],
                    ["anomalies", "Anomalies surface"],
                    ["duplicates", "Doublons"],
                    ["overlaps", "Chevauchements"],
                    ["producers", "Producteurs"],
                  ] as Array<[keyof LayerVisibility, string]>
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span>{label}</span>
                    <Checkbox
                      checked={layerVisibility[key]}
                      onCheckedChange={() => toggleLayer(key)}
                      aria-label={`Activer ${label}`}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Statut des flux</p>
              <ul className="space-y-1">
                {[cleanParcels, anomalies, duplicates, overlaps, producersResponse].map(
                  (response, index) => {
                    const labels = [
                      "Parcelles clean",
                      "Anomalies surface",
                      "Doublons parcelles",
                      "Chevauchements",
                      "Producteurs",
                    ];
                    return (
                      <li key={labels[index]}>
                        {labels[index]} :{" "}
                        <span
                          className={
                            response.error
                              ? "text-destructive"
                              : response.loading
                                ? "text-muted-foreground"
                                : "text-primary"
                          }
                        >
                          {response.error
                            ? "Erreur"
                            : response.loading
                              ? "Chargement…"
                              : "OK"}
                        </span>
                      </li>
                    );
                  },
                )}
              </ul>
            </div>
          </CardContent>
        </Card>
      </motion.section>
    </div>
  );
}
