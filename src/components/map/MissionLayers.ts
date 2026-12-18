import { EXPLORATION_ZOOM } from "./DistrictLayers";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import type { MissionSummary } from "../../types/competition";

export const MISSIONS_SOURCE_ID = "atlas-missions";
export const MISSIONS_CLUSTER_LAYER_ID = "atlas-missions-clusters";
export const MISSIONS_CLUSTER_COUNT_LAYER_ID = "atlas-missions-cluster-count";
export const MISSIONS_SYMBOL_LAYER_ID = "atlas-missions-symbols";
export const MISSION_SELECTED_SOURCE_ID = "atlas-mission-selected";
export const MISSION_SELECTED_HALO_LAYER_ID = "atlas-mission-selected-halo";
export const MISSION_SELECTED_LABEL_LAYER_ID = "atlas-mission-selected-label";

export function missionsToGeoJSON(
  missions: MissionSummary[]
): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: missions.map((m) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: m.position.coordinates,
      },
      properties: {
        id: m.id,
        title: m.title,
        category: m.category,
        points: m.points,
        solved: m.solved,
        iconImage: `marker-${m.category}-${m.solved ? "solved" : "avail"}`,
      },
    })),
  };
}

export function selectedMissionToGeoJSON(
  missions: MissionSummary[],
  selectedMissionId: string | null
): FeatureCollection {
  const selected = missions.find((m) => m.id === selectedMissionId);
  if (!selected) {
    return { type: "FeatureCollection", features: [] };
  }
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: selected.position.coordinates,
        },
        properties: {
          id: selected.id,
          title: selected.title,
          points: selected.points,
        },
      },
    ],
  };
}

export function addMissionLayers(
  map: MapLibreMap,
  missions: MissionSummary[],
  selectedMissionId: string | null
): void {
  if (!map.getSource(MISSIONS_SOURCE_ID)) {
    map.addSource(MISSIONS_SOURCE_ID, {
      type: "geojson",
      data: missionsToGeoJSON(missions),
      cluster: true,
      clusterMaxZoom: 10.5,
      clusterRadius: 22,
    });
  }

  if (!map.getSource(MISSION_SELECTED_SOURCE_ID)) {
    map.addSource(MISSION_SELECTED_SOURCE_ID, {
      type: "geojson",
      data: selectedMissionToGeoJSON(missions, selectedMissionId),
    });
  }

  if (!map.getLayer(MISSION_SELECTED_HALO_LAYER_ID)) {
    map.addLayer({
      id: MISSION_SELECTED_HALO_LAYER_ID,
      type: "symbol",
      source: MISSION_SELECTED_SOURCE_ID,
      layout: {
        "icon-image": "marker-selected-halo",
        "icon-size": 1.05,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
    });
  }

  if (!map.getLayer(MISSIONS_CLUSTER_LAYER_ID)) {
    map.addLayer({
      id: MISSIONS_CLUSTER_LAYER_ID,
      type: "symbol",
      source: MISSIONS_SOURCE_ID,
      minzoom: EXPLORATION_ZOOM,
      filter: ["has", "point_count"],
      layout: {
        "icon-image": "cluster-badge",
        "icon-size": 1.0,
        "icon-allow-overlap": true,
      },
    });
  }

  if (!map.getLayer(MISSIONS_CLUSTER_COUNT_LAYER_ID)) {
    map.addLayer({
      id: MISSIONS_CLUSTER_COUNT_LAYER_ID,
      type: "symbol",
      source: MISSIONS_SOURCE_ID,
      minzoom: EXPLORATION_ZOOM,
      filter: ["has", "point_count"],
      layout: {
        "text-field": ["get", "point_count_abbreviated"],
        "text-font": ["Lato Bold"],
        "text-size": 13,
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": "#f3efe6",
      },
    });
  }

  if (!map.getLayer(MISSIONS_SYMBOL_LAYER_ID)) {
    map.addLayer({
      id: MISSIONS_SYMBOL_LAYER_ID,
      type: "symbol",
      source: MISSIONS_SOURCE_ID,
      minzoom: EXPLORATION_ZOOM,
      filter: ["!", ["has", "point_count"]],
      layout: {
        "icon-image": ["get", "iconImage"],
        "icon-size": ["interpolate", ["linear"], ["zoom"], 10, 0.78, 14, 1.0],
        "icon-allow-overlap": true,
        "text-field": ["step", ["zoom"], "", 13.5, ["get", "title"]],
        "text-font": ["Lato Semibold"],
        "text-size": 11.5,
        "text-offset": [0, 1.65],
        "text-anchor": "top",
        "text-optional": true,
      },
      paint: {
        "text-color": "#f3efe6",
        "text-halo-color": "rgba(6, 9, 17, 0.92)",
        "text-halo-width": 1.5,
      },
    });
  }

  if (!map.getLayer(MISSION_SELECTED_LABEL_LAYER_ID)) {
    map.addLayer({
      id: MISSION_SELECTED_LABEL_LAYER_ID,
      type: "symbol",
      source: MISSION_SELECTED_SOURCE_ID,
      layout: {
        "text-field": ["get", "title"],
        "text-font": ["Lato Bold"],
        "text-size": 12.5,
        "text-offset": [0, 1.8],
        "text-anchor": "top",
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": "#ff4f8b",
        "text-halo-color": "rgba(6, 9, 17, 0.95)",
        "text-halo-width": 2,
      },
    });
  }
}

export function updateMissionMarkers(
  map: MapLibreMap,
  missions: MissionSummary[]
): void {
  const missionSource = map.getSource(MISSIONS_SOURCE_ID) as
    | GeoJSONSource
    | undefined;
  if (missionSource) {
    missionSource.setData(missionsToGeoJSON(missions));
  }
}

export function updateMissionSelection(
  map: MapLibreMap,
  missions: MissionSummary[],
  selectedMissionId: string | null
): void {
  const selectedSource = map.getSource(MISSION_SELECTED_SOURCE_ID) as
    | GeoJSONSource
    | undefined;
  if (selectedSource) {
    selectedSource.setData(selectedMissionToGeoJSON(missions, selectedMissionId));
  }
}
