import { useEffect, useMemo } from "react";
import { ArrowRight, LockOpen, MapPin, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useUIStore } from "../../stores/uiStore";
import type { Chapter } from "../../types/competition";
import { LocationImage } from "../missions/LocationImage";

export function ChapterReveal({ chapters }: { chapters: Chapter[] }) {
  const pending = useUIStore(s => s.pendingRevealChapters);
  const dismiss = useUIStore(s => s.clearRevealChapters);
  const focusChapter = useUIStore(s => s.requestFocusChapter);
  const reducedMotion = useReducedMotion();
  const latest = chapters.find(ch => ch.id === pending.at(-1));
  const regions = chapters.filter(ch => pending.includes(ch.id)).map(ch => ch.regionName);
  const center = useMemo<[number, number] | null>(() => {
    if (!latest) return null;
    const [[west, south], [east, north]] = latest.focusBounds;
    return [(west + east) / 2, (south + north) / 2];
  }, [latest]);

  useEffect(() => {
    if (!latest) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open], :popover-open")) dismiss();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [latest, dismiss]);

  return (
    <div className="reveal-position" aria-live="polite">
      <AnimatePresence>
        {latest && center && (
          <motion.section
            key={latest.id}
            aria-label={`Chapter ${latest.romanNumeral} unlocked`}
            className="chapter-reveal"
            initial={{ opacity: 0, y: reducedMotion ? 0 : -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : -6, pointerEvents: "none" }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: "easeOut" }}
          >
            <header>
              <LocationImage position={center} zoom={11} />
              <div className="relative">
                <p className="mission-meta flex items-center gap-2">
                  <LockOpen size={14} /> Chapter {latest.romanNumeral} unlocked
                </p>
                <h2 className="mission-title mt-1 text-4xl sm:text-[40px]">{latest.title}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-medium">
                  <MapPin size={14} /> {regions.join(" · ")}
                </p>
              </div>
              <button className="reveal-close" onClick={dismiss} aria-label="Dismiss chapter reveal">
                <X size={18} />
              </button>
            </header>
            <div className="p-5 pt-3">
              <p className="text-sm leading-relaxed text-slate-200">{latest.introduction}</p>
              <div className="mt-5 flex items-center gap-4 text-sm">
                <button className="mission-action h-11 flex-1" onClick={() => {
                  focusChapter(latest.id);
                  dismiss();
                }}>
                  Explore {latest.regionName} <ArrowRight size={16} />
                </button>
                <button className="h-11 px-2 text-slate-300 hover:text-white" onClick={dismiss}>
                  Stay here
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
