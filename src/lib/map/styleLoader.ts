import { z } from "zod";
import type { FeatureCollection } from "geojson";
import type { StyleSpecification } from "maplibre-gl";
import type { AtlasManifest, MapTheme } from "../../types/atlas";

const ManifestSchema = z.object({
  id: z.string(),
  version: z.string(),
  attribution: z.string(),
  projection: z.literal("web-mercator"),
  bounds: z.tuple([
    z.tuple([z.number(), z.number()]),
    z.tuple([z.number(), z.number()]),
  ]),
  initialCenter: z.tuple([z.number(), z.number()]),
  minZoom: z.number(),
  maxZoom: z.number(),
  nativeMaxZoom: z.number(),
  styles: z.object({
    night: z.string(),
    day: z.string().optional(),
  }),
  districts: z.string(),
  territories: z.string(),
  fogMasks: z.string().optional(),
  coordinateSystem: z
    .object({
      units: z.string(),
      transformNote: z.string(),
    })
    .optional(),
});

export interface LoadedAtlasAssets {
  manifest: AtlasManifest;
  districts: FeatureCollection;
  territories: FeatureCollection;
  fogMasks: Record<string, FeatureCollection>;
}

function toOriginUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith("pmtiles://")) {
    const inner = pathOrUrl.slice("pmtiles://".length);
    if (/^https?:\/\//i.test(inner)) {
      return pathOrUrl;
    }
    const normalized = inner.startsWith("/") ? inner : `/${inner}`;
    return `pmtiles://${window.location.origin}${normalized}`;
  }
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  // Preserve MapLibre template tokens like {fontstack} and {range} without percent-encoding
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${window.location.origin}${normalized}`;
}

export async function loadAtlasManifest(): Promise<AtlasManifest> {
  const res = await fetch("/maps/atlas-v1/manifest.json");
  if (!res.ok) {
    throw new Error(`Failed to load atlas manifest (${res.status})`);
  }
  const raw = await res.json();
  return ManifestSchema.parse(raw);
}

export async function loadAtlasStyle(
  manifest: AtlasManifest,
  theme: MapTheme
): Promise<StyleSpecification> {
  const stylePath =
    theme === "day" && manifest.styles.day
      ? manifest.styles.day
      : manifest.styles.night;

  const res = await fetch(stylePath);
  if (!res.ok) {
    throw new Error(`Failed to load map style ${stylePath} (${res.status})`);
  }
  const style = (await res.json()) as StyleSpecification & {
    sprite?: string;
    glyphs?: string;
    sources?: Record<string, { url?: string; [key: string]: unknown }>;
  };

  if (style.sprite) {
    style.sprite = toOriginUrl(style.sprite);
  }
  if (style.glyphs) {
    style.glyphs = toOriginUrl(style.glyphs);
  }
  if (style.sources) {
    const pmtilesOverride = (
      theme === "night"
        ? import.meta.env.VITE_NIGHT_PMTILES_URL
        : import.meta.env.VITE_PMTILES_URL
    )?.trim();
    if (pmtilesOverride && style.sources.basemap) {
      style.sources.basemap.url = pmtilesOverride.startsWith("pmtiles://")
        ? pmtilesOverride
        : `pmtiles://${pmtilesOverride}`;
    }
    for (const src of Object.values(style.sources)) {
      if (typeof src.url === "string") {
        src.url = toOriginUrl(src.url);
      }
    }
  }
  return style;
}

export async function loadAtlasGeoAssets(
  manifest: AtlasManifest
): Promise<LoadedAtlasAssets> {
  const [districtsRes, territoriesRes, fogRes] = await Promise.all([
    fetch(manifest.districts),
    fetch(manifest.territories),
    fetch(manifest.fogMasks ?? "/maps/atlas-v1/geojson/fog-masks.json"),
  ]);

  if (!districtsRes.ok || !territoriesRes.ok || !fogRes.ok) {
    throw new Error("Failed to load atlas GeoJSON layers");
  }

  const [districts, territories, fogMasks] = await Promise.all([
    districtsRes.json() as Promise<FeatureCollection>,
    territoriesRes.json() as Promise<FeatureCollection>,
    fogRes.json() as Promise<Record<string, FeatureCollection>>,
  ]);

  return { manifest, districts, territories, fogMasks };
}
