import { MercatorCoordinate, type Map as MapLibreMap } from "maplibre-gl";
import type { LoadedAtlasAssets } from "../../lib/map/styleLoader";
import type { ChapterId } from "../../types/competition";
import { REGION_BORDER } from "./DistrictLayers";

const FOG = "atlas-fog";
const SIZE = 1536;

// Bake once per unlock. MapLibre can then pan and zoom a single static texture.
export function addTerritoryFogLayers(
  map: MapLibreMap,
  { manifest, fogMasks }: LoadedAtlasAssets,
  stage: ChapterId
): void {
  const source = FOG + stage;
  if (map.getSource(source) && map.getLayer(FOG)) return;
  const previous = map.getLayer(FOG);
  if (previous) {
    map.removeLayer(FOG);
    if ("source" in previous) map.removeSource(previous.source);
  }
  const features = fogMasks[stage]?.features;
  if (!features?.length) return;

  const [[west, south], [east, north]] = manifest.bounds;
  const top = MercatorCoordinate.fromLngLat([west, north]);
  const bottom = MercatorCoordinate.fromLngLat([east, south]);
  const mask = document.createElement("canvas");
  mask.width = mask.height = SIZE;
  const ctx = mask.getContext("2d")!;
  ctx.fillStyle = "#091932";
  for (const { geometry } of features) {
    const polygons = geometry.type === "MultiPolygon" ? geometry.coordinates
      : geometry.type === "Polygon" ? [geometry.coordinates] : [];
    for (const polygon of polygons) {
      ctx.beginPath();
      for (const ring of polygon) {
        ring.forEach(([lng, lat], i) => {
          if (lng === undefined || lat === undefined) return;
          const p = MercatorCoordinate.fromLngLat([lng, lat]);
          const x = SIZE * (p.x - top.x) / (bottom.x - top.x);
          const y = SIZE * (p.y - top.y) / (bottom.y - top.y);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
      }
      ctx.fill("evenodd");
    }
  }

  const canvas = mask.cloneNode() as HTMLCanvasElement;
  const fog = canvas.getContext("2d")!;
  fog.filter = "blur(34px)";
  fog.globalAlpha = 0.54;
  fog.drawImage(mask, 0, 0);
  fog.filter = "blur(13px)";
  fog.globalAlpha = 0.42;
  fog.drawImage(mask, 0, 0);

  map.addSource(source, {
    type: "canvas", canvas, animate: false,
    coordinates: [[west, north], [east, north], [east, south], [west, south]],
  });
  map.addLayer({
    id: FOG, type: "raster", source,
    paint: { "raster-fade-duration": 0 },
  }, REGION_BORDER);
}
