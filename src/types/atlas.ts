export type MapTheme = "night" | "day";

export interface AtlasManifest {
  id: string;
  version: string;
  attribution: string;
  projection: "web-mercator";
  bounds: [[number, number], [number, number]];
  initialCenter: [number, number];
  minZoom: number;
  maxZoom: number;
  nativeMaxZoom: number;
  styles: {
    night: string;
    day?: string;
  };
  districts: string;
  territories: string;
  fogMasks?: string;
  coordinateSystem?: {
    units: string;
    transformNote: string;
  };
}

export interface MapPosition {
  atlasVersion: string;
  coordinates: [number, number];
}

export interface DistrictFeatureProperties {
  id: string;
  name: string;
  subtitle?: string;
  chapterId: number;
  territoryId: string;
  labelLng: number;
  labelLat: number;
}

export interface TerritoryFeatureProperties {
  id: string;
  name: string;
  chapterId: number;
}

export interface SavedCamera {
  center: [number, number];
  zoom: number;
}

