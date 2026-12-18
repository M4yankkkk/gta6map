import { useEffect, useRef } from "react";
import { Crosshair } from "lucide-react";
import { MercatorCoordinate } from "maplibre-gl";
import { PMTiles } from "pmtiles";

const archive = new PMTiles("/maps/atlas-v1/tiles/day.pmtiles");

// Crop the local raster tiles around the exact mission coordinates.
export function LocationImage({ position, zoom = 16 }: { position: [number, number]; zoom?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const abort = new AbortController();
    const point = MercatorCoordinate.fromLngLat(position);
    const scale = 256 * 2 ** zoom;
    const left = Math.round(point.x * scale - canvas.width / 2);
    const top = Math.round(point.y * scale - canvas.height / 2);

    async function draw(x: number, y: number) {
      const tile = await archive.getZxy(zoom, x, y, abort.signal);
      if (!tile || abort.signal.aborted) return;
      const bitmap = await createImageBitmap(new Blob([tile.data]));
      ctx.drawImage(bitmap, x * 256 - left, y * 256 - top, 256, 256);
      bitmap.close();
    }
    for (let x = Math.floor(left / 256); x * 256 < left + canvas.width; x++) {
      for (let y = Math.floor(top / 256); y * 256 < top + canvas.height; y++) {
        void draw(x, y).catch(() => {
          if (!abort.signal.aborted) canvas.parentElement?.classList.add("hidden");
        });
      }
    }
    return () => abort.abort();
  }, [position, zoom]);

  return (
    <div className="location-image relative my-3 overflow-hidden rounded-sm bg-slate-800" aria-hidden="true">
      <canvas ref={ref} width={720} height={320} className="w-full object-cover brightness-80" />
      <Crosshair className="absolute top-1/2 left-1/2 -translate-1/2 text-white drop-shadow-md" />
    </div>
  );
}
