import { useEffect, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, X } from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { LocationImage } from "./LocationImage";
import type { Chapter, MissionSummary } from "../../types/competition";
import { CategoryBadge, DifficultyBadge } from "../shared/CategoryBadge";

interface MissionPreviewProps {
  map: MapLibreMap;
  mission: MissionSummary;
  chapters: Chapter[];
  onClose: () => void;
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
          className="mission-action h-10 w-full text-sm">
          View Mission <ArrowRight size={16} />
        </Link>
      </div>
    </aside>
  );
}
