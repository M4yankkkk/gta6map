import { useEffect, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Crosshair, X } from "lucide-react";
import { MercatorCoordinate, type Map as MapLibreMap } from "maplibre-gl";
import { PMTiles } from "pmtiles";
import type { Chapter, MissionSummary } from "../../types/competition";
import { CategoryBadge, DifficultyBadge } from "../shared/CategoryBadge";

interface MissionPreviewProps {
  map: MapLibreMap;
  mission: MissionSummary;
  chapters: Chapter[];
  onClose: () => void;
}

const archive = new PMTiles("/maps/atlas-v1/tiles/day.pmtiles");

// Crop the local raster tiles around the exact mission coordinates.
function LocationImage({ position }: { position: [number, number] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const abort = new AbortController();
    const zoom = 16;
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
  }, [position]);

  return (
    <div className="relative my-3 overflow-hidden rounded-sm bg-slate-800" aria-hidden="true">
      <canvas ref={ref} width={720} height={320} className="w-full object-cover brightness-80" />
      <Crosshair className="absolute top-1/2 left-1/2 -translate-1/2 text-white drop-shadow-md" />
    </div>
  );
}

export function MissionPreview({ map, mission, chapters, onClose }: MissionPreviewProps) {
  const card = useRef<HTMLElement>(null);
  const [lng, lat] = mission.position.coordinates;

  useLayoutEffect(() => {
    const element = card.current!;
    const center: [number, number] = [lng, lat];
    function position() {
      const { x, y } = map.project(center);
      element.style.transform = `translate(${x}px, ${y - 26}px) translate(-50%, -100%)`;
    }
    function frame() {
      const height = map.getContainer().clientHeight;
      const offset = Math.min(element.offsetHeight / 2, height / 2 - (height < 570 ? 100 : 174));
      map.easeTo({
        center, offset: [0, offset], zoom: Math.max(13.6, map.getZoom()),
        duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 380,
      });
    }
    map.on("move", position);
    map.on("resize", frame);
    position();
    frame();
    return () => {
      map.off("move", position);
      map.off("resize", frame);
    };
  }, [map, lng, lat]);

  useEffect(() => {
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onClose]);

  const chapter = chapters.find(c => c.id === mission.chapterId);
  return (
    <aside ref={card} aria-label={`Mission preview: ${mission.title}`}
      className="absolute top-0 left-0 z-30 w-[min(390px,92vw)] rounded-md bg-[#151c21] text-white shadow-2xl after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-x-[11px] after:border-t-[11px] after:border-x-transparent after:border-t-[#151c21]">
      <div className="max-h-[max(150px,calc(100dvh-310px))] overflow-y-auto overscroll-contain p-4 [@media(max-height:570px)]:max-h-[calc(100dvh-160px)]">
        <button type="button" onClick={onClose} aria-label="Close mission preview"
          className="absolute top-0 right-0 z-10 grid size-10 cursor-pointer place-items-center rounded-md bg-[#151c21] hover:text-pink-300">
          <X size={17} />
        </button>
        <h2 className="font-display px-6 text-center text-[29px] leading-tight font-bold tracking-wide text-[#ff9fc6] uppercase">
          {mission.title}
        </h2>
        <p className="mt-1 text-center font-mono-tech text-[11px] tracking-wide text-slate-300 uppercase">
          Ch {chapter?.romanNumeral} · {mission.districtName}
        </p>
        <p className="mt-3 text-sm leading-relaxed">{mission.briefing}</p>
        <LocationImage position={mission.position.coordinates} />
        <div className="my-3 flex flex-wrap items-center justify-center gap-2">
          <CategoryBadge category={mission.category} />
          <DifficultyBadge difficulty={mission.difficulty} />
          <span className="font-mono-tech text-xs text-amber-300">{mission.points} RP</span>
          {mission.solved && <span className="text-xs text-teal-300">Solved</span>}
        </div>
        <Link to={`/missions/${mission.id}`}
          className="flex h-10 items-center justify-center gap-2 rounded border border-pink-300/30 bg-[#35283c] text-sm font-semibold hover:bg-[#51334b]">
          View Mission <ArrowRight size={16} />
        </Link>
      </div>
    </aside>
  );
}
