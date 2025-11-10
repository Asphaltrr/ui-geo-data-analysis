"use client";

import { useEffect, useMemo, useRef } from "react";
import type {
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  Point,
} from "geojson";
import {
  GeoJSON,
  LayersControl,
  MapContainer,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";

type LayerVisibility = {
  clean: boolean;
  raw: boolean;
  anomalies: boolean;
  duplicates: boolean;
  overlaps: boolean;
  producers: boolean;
  forests: boolean;
};

type LegendItem = {
  color: string;
  label: string;
};

export type MapViewData = {
  clean: FeatureCollection | null;
  raw: FeatureCollection | null;
  anomalies: FeatureCollection | null;
  duplicates: FeatureCollection | null;
  overlaps: FeatureCollection | null;
  producers: FeatureCollection<Point, GeoJsonProperties> | null;
  forests?: FeatureCollection | null;
};

type MapViewProps = {
  data: MapViewData;
  layerVisibility: LayerVisibility;
  legendItems: LegendItem[];
  focusPoint: [number, number] | null;
  highlightCode: string | null;
};

const DEFAULT_CENTER: [number, number] = [7.54, -5.55];
const DEFAULT_ZOOM = 7;

const styles = {
  clean: {
    color: "#2ECC71",
    weight: 1.2,
    fillColor: "#A9DFBF",
    fillOpacity: 0.6,
  },
  raw: {
    color: "#95A5A6",
    weight: 1,
    fillColor: "#D5DBDB",
    fillOpacity: 0.25,
  },
  anomalies: {
    color: "#E74C3C",
    weight: 2,
    fillColor: "#E74C3C",
    fillOpacity: 0.7,
  },
  duplicates: {
    color: "#F1C40F",
    weight: 2,
    dashArray: "4,4",
    fillOpacity: 0,
  },
  overlaps: {
    color: "#9B59B6",
    weight: 1.5,
    fillColor: "#BB8FCE",
    fillOpacity: 0.5,
  },
  forests: {
    color: "#145A32",
    weight: 1,
    fillColor: "#229954",
    fillOpacity: 0.3,
  },
  producer: {
    radius: 5,
    fillColor: "#3498DB",
    color: "#FFFFFF",
    weight: 1,
    fillOpacity: 0.85,
  },
};

const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = markerIcon;

const hasFeatures = <T extends Geometry>(
  collection: FeatureCollection<T> | null | undefined,
): collection is FeatureCollection<T> => {
  return (
    !!collection &&
    collection.type === "FeatureCollection" &&
    Array.isArray(collection.features)
  );
};

export function MapView({
  data,
  layerVisibility,
  legendItems,
  focusPoint,
  highlightCode,
}: MapViewProps): React.ReactNode {
  const mapRef = useRef<L.Map | null>(null);

  const bounds = useMemo(() => {
    if (!data.clean) {
      return null;
    }
    const layer = L.geoJSON(data.clean);
    return layer.getBounds();
  }, [data.clean]);

  useEffect(() => {
    if (focusPoint && mapRef.current) {
      mapRef.current.flyTo(focusPoint, 15, { duration: 1 });
    }
  }, [focusPoint]);

  useEffect(() => {
    if (bounds && mapRef.current) {
      mapRef.current.fitBounds(bounds, { padding: [24, 24] });
    }
  }, [bounds]);

  const highlightFeature = (properties?: GeoJsonProperties): boolean => {
    if (!highlightCode || !properties) {
      return false;
    }
    const codesToCheck = [
      properties.code_plantation,
      properties.code_producteur,
      properties.id,
      properties.Farms_ID,
    ]
      .filter(Boolean)
      .map((value) => String(value).toLowerCase());

    return codesToCheck.includes(highlightCode.toLowerCase());
  };

  function SetMapRef() {
    const map = useMap();
    useEffect(() => {
      mapRef.current = map;
    }, [map]);
    return null;
  }

  return (
    <div className="relative">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        style={{ height: 640, width: "100%" }}
        className="overflow-hidden rounded-xl border border-border shadow"
      >
        <SetMapRef />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <LayersControl position="topright">
          {layerVisibility.clean && hasFeatures(data.clean) ? (
            <LayersControl.Overlay
              key={`clean-${data.clean.features.length}`}
              checked
              name="Parcelles clean"
            >
              <GeoJSON
                data={
                  data.clean as FeatureCollection<Geometry, GeoJsonProperties>
                }
                style={(feature) => ({
                  ...styles.clean,
                  weight: highlightFeature(feature?.properties) ? 3 : 1.2,
                  fillOpacity: highlightFeature(feature?.properties)
                    ? 0.75
                    : styles.clean.fillOpacity,
                })}
                onEachFeature={(feature, layer) => {
                  const props = feature.properties ?? {};
                  const content = `
                    <div>
                      <strong>${props.code_plantation ?? "Parcelle"}</strong><br/>
                      Producteur: ${props.code_producteur ?? "N/A"}<br/>
                      Coop: ${props.cooperative ?? "N/A"}<br/>
                      Surface calculée: ${
                        props.surface_calculee_ha
                          ? Number(props.surface_calculee_ha).toFixed(2)
                          : "—"
                      } ha
                    </div>
                  `;
                  layer.bindPopup(content);
                }}
              />
            </LayersControl.Overlay>
          ) : null}

          {layerVisibility.raw && hasFeatures(data.raw) ? (
            <LayersControl.Overlay
              name="Parcelles brutes"
              key={`raw-${data.raw.features?.length ?? 0}`}
              checked={false}
            >
              <GeoJSON
                data={
                  data.raw as FeatureCollection<Geometry, GeoJsonProperties>
                }
                style={() => styles.raw}
              />
            </LayersControl.Overlay>
          ) : null}

          {layerVisibility.anomalies && hasFeatures(data.anomalies) ? (
            <LayersControl.Overlay
              name="Anomalies surface"
              key={`anomalies-${data.anomalies.features.length}`}
              checked
            >
              <GeoJSON
                data={
                  data.anomalies as FeatureCollection<
                    Geometry,
                    GeoJsonProperties
                  >
                }
                style={(feature) => ({
                  ...styles.anomalies,
                  weight: highlightFeature(feature?.properties) ? 3 : 2,
                })}
                onEachFeature={(feature, layer) => {
                  const props = feature.properties ?? {};
                  const content = `
                    <div>
                      <strong>${props.code_plantation ?? "Plantation"}</strong><br/>
                      Écart surface: ${
                        props.ecart_surface_pct
                          ? Number(props.ecart_surface_pct).toFixed(1)
                          : "—"
                      }%<br/>
                      Surface calculée: ${
                        props.surface_calculee_ha
                          ? Number(props.surface_calculee_ha).toFixed(2)
                          : "—"
                      } ha<br/>
                      Coop: ${props.cooperative ?? "N/A"}
                    </div>
                  `;
                  layer.bindPopup(content);
                }}
              />
            </LayersControl.Overlay>
          ) : null}

          {layerVisibility.duplicates && hasFeatures(data.duplicates) ? (
            <LayersControl.Overlay
              name="Doublons parcelles"
              key={`duplicates-${data.duplicates.features.length}`}
              checked
            >
              <GeoJSON
                data={
                  data.duplicates as FeatureCollection<
                    Geometry,
                    GeoJsonProperties
                  >
                }
                style={() => styles.duplicates}
                onEachFeature={(feature, layer) => {
                  const props = feature.properties ?? {};
                  const content = `
                    <div>
                      <strong>${props.id_parcelle ?? "Parcelle"}</strong><br/>
                      Occurrences: ${
                        props.nb_occurrences ?? props.occurrences ?? "—"
                      }<br/>
                      Producteur: ${props.code_producteur ?? "N/A"}
                    </div>
                  `;
                  layer.bindPopup(content);
                }}
              />
            </LayersControl.Overlay>
          ) : null}

          {layerVisibility.overlaps && hasFeatures(data.overlaps) ? (
            <LayersControl.Overlay
              name="Chevauchements"
              key={`overlaps-${data.overlaps.features.length}`}
              checked
            >
              <GeoJSON
                data={
                  data.overlaps as FeatureCollection<
                    Geometry,
                    GeoJsonProperties
                  >
                }
                style={() => styles.overlaps}
                onEachFeature={(feature, layer) => {
                  const props = feature.properties ?? {};
                  const content = `
                    <div>
                      <strong>${props.id_1 ?? "ID 1"}</strong> ↔ <strong>${
                        props.id_2 ?? "ID 2"
                      }</strong><br/>
                      Chevauchement: ${
                        props.pourcentage_chevauchement
                          ? Number(props.pourcentage_chevauchement).toFixed(1)
                          : "—"
                      }%
                    </div>
                  `;
                  layer.bindPopup(content);
                }}
              />
            </LayersControl.Overlay>
          ) : null}

          {layerVisibility.producers && hasFeatures(data.producers) ? (
            <LayersControl.Overlay
              name="Producteurs"
              key={`producers-${data.producers.features.length}`}
              checked
            >
              <GeoJSON
                data={
                  data.producers as FeatureCollection<Point, GeoJsonProperties>
                }
                pointToLayer={(_feature, latlng) =>
                  L.circleMarker(latlng, styles.producer)
                }
                onEachFeature={(feature, layer) => {
                  const props = feature.properties ?? {};
                  const content = `
                    <div>
                      <strong>${props.code_producteur ?? "Producteur"}</strong><br/>
                      Coop: ${props.cooperative ?? "N/A"}<br/>
                      Taux anomalies: ${
                        props.taux_anomalies !== undefined
                          ? Number(props.taux_anomalies).toFixed(1)
                          : "—"
                      }%<br/>
                      Couverture géo: ${
                        props.taux_couverture_geo !== undefined
                          ? Number(props.taux_couverture_geo).toFixed(1)
                          : "—"
                      }%
                    </div>
                  `;
                  layer.bindPopup(content);
                }}
              />
            </LayersControl.Overlay>
          ) : null}

          {layerVisibility.forests && data.forests ? (
            <LayersControl.Overlay
              name="Forêts classées"
              key={`forests-${data.forests.features.length}`}
              checked
            >
              <GeoJSON
                data={
                  data.forests as FeatureCollection<
                    Geometry,
                    GeoJsonProperties
                  >
                }
                style={() => styles.forests}
              />
            </LayersControl.Overlay>
          ) : null}
        </LayersControl>

        <LegendControl items={legendItems} />
        <MiniMapControl />
        <ResetViewControl bounds={bounds} />
      </MapContainer>
    </div>
  );
}

function LegendControl({ items }: { items: LegendItem[] }) {
  const map = useMap();

  useEffect(() => {
    // `L.control`'s type can be difficult to call directly in some @types/leaflet
    // versions. Create a tiny typed factory to avoid the "not callable" error
    // without resorting to `any`.
    type ControlFactory = (opts?: L.ControlOptions) => L.Control;
    const createControl = (L.control as unknown as ControlFactory);
    const legend = createControl({ position: "bottomright" });

    legend.onAdd = () => {
      const div = L.DomUtil.create(
        "div",
        "rounded-md bg-background/90 p-3 text-xs shadow-lg border border-border space-y-2",
      );
      div.innerHTML = `<div class="font-semibold text-foreground">Légende</div>`;
      const list = document.createElement("ul");
      list.className = "space-y-1";

      items.forEach((item) => {
        const listItem = document.createElement("li");
        listItem.className = "flex items-center gap-2 text-foreground";
        listItem.innerHTML = `<span style="background:${item.color}; width:12px; height:12px; display:inline-block; border-radius:2px;"></span>${item.label}`;
        list.appendChild(listItem);
      });

      div.appendChild(list);
      return div;
    };

    legend.addTo(map);

    return () => {
      legend.remove();
    };
  }, [items, map]);

  return null;
}

function MiniMapControl() {
  const map = useMap();

  useEffect(() => {
    const miniMapContainer = L.DomUtil.create("div", "rounded overflow-hidden");
    miniMapContainer.style.width = "140px";
    miniMapContainer.style.height = "140px";
    miniMapContainer.style.boxShadow = "0 0 12px rgba(0,0,0,0.3)";

  type ControlFactory = (opts?: L.ControlOptions) => L.Control;
  const createControl = (L.control as unknown as ControlFactory);
  const control = createControl({ position: "bottomleft" });
    let miniMap: L.Map | null = null;

    control.onAdd = () => {
      miniMap = L.map(miniMapContainer, {
        attributionControl: false,
        zoomControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(
        miniMap,
      );
      miniMap.setView(map.getCenter(), Math.max(map.getZoom() - 2, 0));
      return miniMapContainer;
    };

    control.addTo(map);

    const sync = () => {
      if (miniMap) {
        miniMap.setView(map.getCenter(), Math.max(map.getZoom() - 2, 0));
      }
    };

    map.on("move", sync);

    return () => {
      map.off("move", sync);
      if (miniMap) {
        miniMap.remove();
      }
      control.remove();
    };
  }, [map]);

  return null;
}

function ResetViewControl({ bounds }: { bounds: L.LatLngBounds | null }) {
  const map = useMap();

  useEffect(() => {
    if (!bounds) {
      return;
    }

  type ControlFactory = (opts?: L.ControlOptions) => L.Control;
  const createControl = (L.control as unknown as ControlFactory);
  const control = createControl({ position: "topleft" });

    control.onAdd = () => {
      const button = L.DomUtil.create(
        "button",
        "leaflet-bar bg-background text-foreground px-3 py-2 text-xs font-semibold",
      );
      button.innerHTML = "Reset view";
      button.style.cursor = "pointer";
      button.onclick = (event) => {
        event.stopPropagation();
        map.fitBounds(bounds, { padding: [24, 24] });
      };
      return button;
    };

    control.addTo(map);

    return () => {
      control.remove();
    };
  }, [bounds, map]);

  return null;
}
