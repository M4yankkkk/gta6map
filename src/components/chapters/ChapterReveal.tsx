import { Compass, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useUIStore } from "../../stores/uiStore";
import type { Chapter, ChapterId } from "../../types/competition";

interface ChapterRevealProps {
  chapters: Chapter[];
}

export function ChapterReveal({ chapters }: ChapterRevealProps) {
  const pendingRevealChapters = useUIStore((s) => s.pendingRevealChapters);
  const clearRevealChapters = useUIStore((s) => s.clearRevealChapters);
  const requestFocusChapter = useUIStore((s) => s.requestFocusChapter);

  if (pendingRevealChapters.length === 0) return null;

  const latestId = pendingRevealChapters[pendingRevealChapters.length - 1] as ChapterId;
  const latest = chapters.find((c) => c.id === latestId);
  if (!latest) return null;

  const unlockedLabels = pendingRevealChapters
    .map((id) => chapters.find((c) => c.id === id))
    .filter((c): c is Chapter => Boolean(c))
    .map((c) => `Ch ${c.romanNumeral}: ${c.regionName}`);

  const handleExplore = () => {
    requestFocusChapter(latestId);
    clearRevealChapters();
  };

  return (
    <AnimatePresence>
      <div
        className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4"
        role="dialog"
        aria-live="polite"
        aria-label={`Chapter ${latest.romanNumeral} unlocked`}
      >
        <motion.div
          initial={{ opacity: 0, y: -14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-auto w-full max-w-lg rounded-2xl border border-[#ff4f8b]/50 bg-[#090e1a]/95 p-5 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-widest text-[#ff4f8b]">
              <Sparkles className="h-4 w-4" />
              <span>Territory Revealed</span>
            </div>
            <button
              type="button"
              onClick={clearRevealChapters}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Dismiss chapter reveal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-white">
            Chapter {latest.romanNumeral} — {latest.title}
          </h2>
          <p className="mt-0.5 font-mono-tech text-xs text-[#2dd4bf]">
            {unlockedLabels.join(" · ")}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {latest.introduction}
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExplore}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#ff4f8b] px-4 text-sm font-semibold text-white transition hover:bg-[#ff689c]"
            >
              <Compass className="h-4 w-4" />
              Explore Chapter {latest.romanNumeral}
            </button>
            <button
              type="button"
              onClick={clearRevealChapters}
              className="inline-flex h-10 items-center rounded-lg border border-slate-600/60 px-4 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Stay Here
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

