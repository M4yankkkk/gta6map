import type { FilterSpecification, Map as MapLibreMap } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import type { ChapterId } from "../../types/competition";

export const REGION_BORDER = "atlas-region-border";
const REGION_LABEL = "atlas-region-label";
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
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0.6, 14, 0],
      },
    });
  }

  if (!map.getLayer(REGION_LABEL)) {
    map.addLayer({
      id: REGION_LABEL, maxzoom: 11.5, type: "symbol", source: TERRITORIES_SOURCE_ID,
      filter: ["==", ["geometry-type"], "Point"],
      layout: {
        "text-font": ["Lato Bold"],
        "text-field": ["get", "name"],
        "text-transform": "uppercase",
        "text-size": ["interpolate", ["linear"], ["zoom"], 9, 12, 12, 17],
        "text-max-width": 20,
        "text-letter-spacing": 0.17,
        "text-padding": 4,
        "text-variable-anchor": ["center", "top", "bottom"],
      },
      paint: {
        "text-color": "#f4fbff",
        "text-halo-color": "#102136",
        "text-halo-width": 2,
      },
    });
  }
  updateUnlockedDistrictFilter(map, highestUnlockedChapter);

  if (!map.getLayer(DISTRICTS_LABEL_LAYER_ID)) {
    map.addLayer({
      id: DISTRICTS_LABEL_LAYER_ID,
      type: "symbol",
      source: DISTRICTS_SOURCE_ID,
      minzoom: 11.5,
      filter: ["<=", ["get", "chapterId"], highestUnlockedChapter],
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Lato Bold"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 10, 11, 14, 15],
        "text-transform": "uppercase",
        "text-letter-spacing": 0.14,
        "text-variable-anchor": ["top", "bottom", "left", "right"],
        "text-radial-offset": 1.6,
      },
      paint: {
        "text-color": "#f3efe6",
        "text-halo-color": "rgba(6, 9, 17, 0.92)",
        "text-halo-width": 2,
      },
    });
  }
}

export function updateUnlockedDistrictFilter(
  map: MapLibreMap,
  highestUnlockedChapter: ChapterId
): void {
  if (map.getLayer(REGION_LABEL)) {
    map.setLayoutProperty(REGION_LABEL, "text-field", [
      "case", [">", ["get", "chapterId"], highestUnlockedChapter],
      ["format", ["get", "name"], {}, "\nLOCKED", { "font-scale": 0.65, "text-color": "#a6c4dc" }],
      ["format", ["get", "name"], {}],
    ]);
  }
  if (map.getLayer(REGION_BORDER)) {
    map.setPaintProperty(REGION_BORDER, "line-color", [
      "case", [">", ["get", "first"], highestUnlockedChapter], "#829cb4",
      [">", ["get", "last"], highestUnlockedChapter], "#79fff0", "#ffffff",
    ]);
  }
  const filter: FilterSpecification = [
    "<=",
    ["get", "chapterId"],
    highestUnlockedChapter,
  ];
  if (map.getLayer(DISTRICTS_LABEL_LAYER_ID)) {
    map.setFilter(DISTRICTS_LABEL_LAYER_ID, filter);
  }
}
