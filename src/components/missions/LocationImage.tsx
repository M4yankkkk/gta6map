import { useEffect, useRef } from "react";
import { Crosshair } from "lucide-react";
import { MercatorCoordinate } from "maplibre-gl";
import { PMTiles } from "pmtiles";
import { archiveUrl } from "../../lib/map/archiveUrl";

const archive = new PMTiles(archiveUrl("day"));

// Crop the daytime raster tiles around the exact mission coordinates.
export function LocationImage({ position, zoom = 16 }: { position: [number, number]; zoom?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const abort = new AbortController();
    canvas.parentElement?.classList.remove("hidden");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let drawn = 0;
    const point = MercatorCoordinate.fromLngLat(position);
    const scale = 256 * 2 ** zoom;
    const left = Math.round(point.x * scale - canvas.width / 2);
    const top = Math.round(point.y * scale - canvas.height / 2);

    async function draw(x: number, y: number) {
      const tile = await archive.getZxy(zoom, x, y, abort.signal);
      if (!tile || abort.signal.aborted) return;
      const bitmap = await createImageBitmap(new Blob([tile.data]));
      if (!abort.signal.aborted) {
        ctx.drawImage(bitmap, x * 256 - left, y * 256 - top, 256, 256);
        drawn++;
      }
      bitmap.close();
    }
    const tiles: Promise<void>[] = [];
    for (let x = Math.floor(left / 256); x * 256 < left + canvas.width; x++) {
      for (let y = Math.floor(top / 256); y * 256 < top + canvas.height; y++) {
        tiles.push(draw(x, y));
      }
    }
    void Promise.allSettled(tiles).then(results => {
      if (abort.signal.aborted || drawn > 0) return;
      canvas.parentElement?.classList.add("hidden");
      const failure = results.find(result => result.status === "rejected");
      console.warn("Location preview unavailable", failure?.reason ?? "No tiles at this location");
    });
    return () => abort.abort();
  }, [position, zoom]);

  return (
    <div className="location-image relative my-3 overflow-hidden rounded-sm bg-slate-800" aria-hidden="true">
      <canvas ref={ref} width={720} height={320} className="w-full object-cover brightness-80" />
      <Crosshair className="absolute top-1/2 left-1/2 -translate-1/2 text-white drop-shadow-md" />
    </div>
  );
}
