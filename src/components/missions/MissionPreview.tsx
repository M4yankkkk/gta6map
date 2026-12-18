import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, MapPin, X } from "lucide-react";
import type { Chapter, MissionSummary } from "../../types/competition";
import { CategoryBadge, DifficultyBadge } from "../shared/CategoryBadge";

interface MissionPreviewProps {
  mission: MissionSummary | null;
  chapters: Chapter[];
  onClose: () => void;
}

export function MissionPreview({ mission, chapters, onClose }: MissionPreviewProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mission) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mission, onClose]);

  if (!mission) return null;

  const chapter = chapters.find((c) => c.id === mission.chapterId);

  return (
    <aside
      aria-label={`Mission preview: ${mission.title}`}
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t border-slate-400/25 bg-[#090e1a]/95 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-xl md:inset-x-auto md:top-22 md:right-4 md:bottom-auto md:w-88 md:rounded-2xl md:border md:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-slate-400">
            Ch {chapter?.romanNumeral ?? mission.chapterId} · {mission.districtName}
          </span>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 text-slate-300 transition hover:border-slate-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff4f8b]"
          aria-label="Close mission preview"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-white">
        {mission.title}
      </h2>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <CategoryBadge category={mission.category} />
        <DifficultyBadge difficulty={mission.difficulty} />
        <span className="rounded-md border border-[#f5b942]/35 bg-[#f5b942]/10 px-2 py-0.5 font-mono-tech text-xs font-semibold text-[#f5b942]">
          {mission.points} RP
        </span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        {mission.briefing}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800 pt-3.5">
        <div className="flex items-center gap-1.5 text-xs">
          {mission.solved ? (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Solved
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-[#2dd4bf]" />
              Available
            </span>
          )}
        </div>

        <Link
          to={`/missions/${mission.id}`}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#ff4f8b] px-4 text-sm font-semibold text-white transition hover:bg-[#ff669b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2dd4bf]"
        >
          <span>View Mission</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </aside>
  );
}

