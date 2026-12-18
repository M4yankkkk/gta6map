import type { FilterSpecification, Map as MapLibreMap } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import type { ChapterId } from "../../types/competition";

export const REGION_BORDER = "atlas-region-border";
export const EXPLORATION_ZOOM = 10.5;
export const TERRITORIES_SOURCE_ID = "atlas-territories";
export const DISTRICTS_SOURCE_ID = "atlas-districts";
export const DISTRICTS_LABEL_LAYER_ID = "atlas-districts-label";

export function addDistrictAndTerritoryLayers(
  map: MapLibreMap,
  territories: FeatureCollection,
  districts: FeatureCollection,
  highestUnlockedChapter: ChapterId
): void {
  if (!map.getSource(TERRITORIES_SOURCE_ID)) {
    map.addSource(TERRITORIES_SOURCE_ID, {
      type: "geojson",
      data: territories,
    });
  }

  if (!map.getSource(DISTRICTS_SOURCE_ID)) {
    map.addSource(DISTRICTS_SOURCE_ID, {
      type: "geojson",
      data: districts,
    });
  }

  if (!map.getLayer(REGION_BORDER)) {
    map.addLayer({
      id: REGION_BORDER, type: "line", source: TERRITORIES_SOURCE_ID,
      filter: ["==", ["geometry-type"], "LineString"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#d2faff",
        "line-dasharray": [4, 5],
        "line-width": 1.4,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 10, 0.42, 13, 0],
      },
    });
  }

  if (!map.getLayer(DISTRICTS_LABEL_LAYER_ID)) {
    map.addLayer({
      id: DISTRICTS_LABEL_LAYER_ID,
      type: "symbol",
      source: DISTRICTS_SOURCE_ID,
      minzoom: EXPLORATION_ZOOM,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Lato Bold"],
        "symbol-sort-key": ["case", ["get", "local"], 1, 0],
        "text-size": ["interpolate", ["linear"], ["zoom"],
          11, ["case", ["get", "local"], 10, 12],
          14, ["case", ["get", "local"], 13, 16],
        ],
        "text-transform": ["case", ["get", "local"], "none", "uppercase"],
        "text-letter-spacing": ["case", ["get", "local"], 0.04, 0.14],
        "text-padding": 5,
        "text-variable-anchor": ["center", "top", "bottom", "left", "right"],
        "text-radial-offset": 1.6,
      },
      paint: {
        "text-opacity": ["interpolate", ["linear"], ["zoom"], EXPLORATION_ZOOM, 0, EXPLORATION_ZOOM + 0.35, 1],
        "text-color": "#f3efe6",
        "text-halo-color": "rgba(6, 9, 17, 0.92)",
        "text-halo-width": 2,
      },
    });
  }
  updateUnlockedDistrictFilter(map, highestUnlockedChapter);
}

export function updateUnlockedDistrictFilter(
  map: MapLibreMap,
  highestUnlockedChapter: ChapterId
): void {
  if (map.getLayer(REGION_BORDER)) {
    map.setPaintProperty(REGION_BORDER, "line-color", [
      "case", [">", ["get", "first"], highestUnlockedChapter], "#829cb4",
      [">", ["get", "last"], highestUnlockedChapter], "#79fff0", "#ffffff",
    ]);
  }
  const filter: FilterSpecification = [
    "all",
    ["<=", ["get", "chapterId"], highestUnlockedChapter],
    [">=", ["zoom"], ["get", "minZoom"]],
    ["<=", ["zoom"], ["coalesce", ["get", "maxZoom"], 17]],
  ];
  if (map.getLayer(DISTRICTS_LABEL_LAYER_ID)) {
    map.setFilter(DISTRICTS_LABEL_LAYER_ID, filter);
  }
}
