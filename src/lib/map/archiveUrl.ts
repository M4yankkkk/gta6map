import type { MapTheme } from "../../types/atlas";

// MapLibre needs the protocol prefix, while PMTiles itself needs a fetch URL.
export function archiveUrl(theme: MapTheme, fallback = `/maps/atlas-v1/tiles/${theme}.pmtiles`) {
  const override = theme === "night"
    ? import.meta.env.VITE_NIGHT_PMTILES_URL
    : import.meta.env.VITE_PMTILES_URL;
  return (override?.trim() || fallback).replace(/^pmtiles:\/\//i, "");
}
