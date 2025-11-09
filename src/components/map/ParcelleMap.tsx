"use client";

import { useEffect, useMemo } from "react";
import type { FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import {
  GeoJSON,
  MapContainer,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { useApiResource } from "@/hooks/useApiResource";

type ParcelleMapProps = {
  geojsonPath?: string;
  height?: number;
};

const DEFAULT_CENTER: [number, number] = [7.54, -5.55];
const DEFAULT_ZOOM = 7;

const defaultStyle: L.PathOptions = {
  color: "var(--color-primary)",
  weight: 1,
  fillColor: "var(--color-primary)",
  fillOpacity: 0.15,
};

const markerIcon = L.icon({
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = markerIcon;

function FitBoundsControl({ data }: { data: FeatureCollection | null }) {
  const map = useMap();

  useEffect(() => {
    if (!data) return;
    const layer = L.geoJSON(data);
    const bounds = layer.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [16, 16] });
    }
  }, [data, map]);

  return null;
}

export function ParcelleMap({
  geojsonPath = "data/parcelles_clean.geojson",
  height = 480,
}: ParcelleMapProps): React.ReactNode {
  const { data, loading, errorMessage } =
    useApiResource<FeatureCollection>(geojsonPath);

  const memoizedData = useMemo(() => data ?? null, [data]);

  return (
    <div className="space-y-3">
      {loading && (
        <div
          className="w-full animate-pulse rounded-lg bg-muted"
          style={{ height }}
        />
      )}
      {errorMessage && (
        <p className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          Impossible de charger la couche GeoJSON&nbsp;: {errorMessage}
        </p>
      )}
  {!loading && !memoizedData && !errorMessage ? (
        <div className="rounded-md border border-dashed border-muted-foreground/40 px-3 py-8 text-center text-sm text-muted-foreground">
          Aucun polygone disponible dans {geojsonPath}.
        </div>
      ) : null}
      {memoizedData ? (
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={DEFAULT_ZOOM}
          scrollWheelZoom={true}
          style={{ height, width: "100%" }}
          className="overflow-hidden rounded-xl border border-border shadow-sm"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBoundsControl data={memoizedData} />
          <GeoJSON
            key={memoizedData.features.length}
            data={memoizedData as FeatureCollection<Geometry, GeoJsonProperties>}
            style={() => defaultStyle}
            onEachFeature={(feature, layer) => {
              const props = feature.properties ?? {};
              const parcelleId =
                props.code_plantation ||
                props.id ||
                props.Farms_ID ||
                "Parcelle";
              const superficie =
                props.superficie_cacao_ha ??
                props.surface_calculee_ha ??
                props.Superficie;
              const popupContent = `
                <div>
                  <strong>${parcelleId}</strong><br/>
                  ${superficie ? `Surface: ${Number(superficie).toFixed(2)} ha<br/>` : ""}
                  ${props.code_producteur ? `Producteur: ${props.code_producteur}` : ""}
                </div>
              `;
              layer.bindPopup(popupContent);
              layer.on({
                mouseover: () => {
                  (layer as unknown as L.Path).setStyle({
                    weight: 2,
                    fillOpacity: 0.3,
                  });
                },
                mouseout: () => {
                  (layer as unknown as L.Path).setStyle(defaultStyle);
                },
              });
            }}
          >
            <Tooltip sticky className="bg-card text-card-foreground">
              Parcelles nettoyées
            </Tooltip>
          </GeoJSON>
        </MapContainer>
      ) : null}
    </div>
  );
}
