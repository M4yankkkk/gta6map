import { CheckCircle2, List, Lock, Trophy, Users } from "lucide-react";
import { getNextChapterProgress } from "../../lib/progression/eligibility";
import { useUIStore } from "../../stores/uiStore";
import type { Chapter, ChapterId, MissionSummary, Progress } from "../../types/competition";

interface ChapterHUDProps {
  chapters: Chapter[];
  progress: Progress;
  missions: MissionSummary[];
}

export function ChapterHUD({ chapters, progress, missions }: ChapterHUDProps) {
  const setMissionListOpen = useUIStore((s) => s.setMissionListOpen);
  const requestFocusChapter = useUIStore((s) => s.requestFocusChapter);

  const currentChapter = chapters.find(
    (c) => c.id === progress.highestUnlockedChapter
  );
  const nextInfo = getNextChapterProgress(
    progress.highestUnlockedChapter,
    progress.totalRP,
    chapters
  );
  const solvedCount = missions.filter((m) => m.solved).length;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 p-2.5 sm:p-3.5">
      <div className="pointer-events-auto mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-400/20 bg-[#090e1a]/88 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
        {/* Brand Identity */}
        <div className="flex items-center gap-2.5">
          <svg
            viewBox="0 0 32 32"
            className="h-8 w-8 shrink-0"
            aria-hidden="true"
          >
            <polygon
              points="16,2 29,9.5 29,22.5 16,30 3,22.5 3,9.5"
              fill="#0c1526"
              stroke="#ff4f8b"
              strokeWidth="2"
            />
            <path
              d="M9 12 L16 22 L23 12"
              fill="none"
              stroke="#2dd4bf"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold uppercase tracking-wider text-slate-50 leading-none">
                Vice Atlas
              </span>
              <span className="rounded border border-[#ff4f8b]/40 bg-[#ff4f8b]/12 px-1.5 py-0.5 font-mono-tech text-[10px] uppercase tracking-wider text-[#ff4f8b]">
                Demo
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Operation Sundown
            </p>
          </div>
        </div>

        {/* Chapter & RP Progress */}
        <div className="flex min-w-[200px] flex-1 flex-col gap-1 sm:max-w-md sm:px-3">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-display text-sm font-semibold uppercase tracking-wide text-slate-100">
              Ch {currentChapter?.romanNumeral ?? "I"} ·{" "}
              <span className="text-[#2dd4bf]">
                {currentChapter?.title ?? "Small Beginnings"}
              </span>
            </span>
            <span className="font-mono-tech text-xs font-semibold text-[#f5b942]">
              {progress.totalRP.toLocaleString()} RP
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800"
              role="progressbar"
              aria-valuenow={nextInfo.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Chapter unlock progress"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2dd4bf] to-[#ff4f8b] transition-all duration-300"
                style={{ width: `${nextInfo.percent}%` }}
              />
            </div>
            <span className="font-mono-tech text-[10px] text-slate-400 whitespace-nowrap">
              {progress.campaignComplete ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Trophy className="h-3 w-3" /> Complete
                </span>
              ) : nextInfo.nextChapter ? (
                `${nextInfo.remainingRP.toLocaleString()} RP to Ch ${nextInfo.nextChapter.romanNumeral}`
              ) : (
                "Final Chapter"
              )}
            </span>
          </div>
        </div>

        {/* Chapter I-VI Pills (Desktop/Tablet) */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Campaign chapters"
        >
          {chapters.map((ch) => {
            const unlocked = ch.id <= progress.highestUnlockedChapter;
            const isCurrent = ch.id === progress.highestUnlockedChapter;
            return (
              <button
                key={ch.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && requestFocusChapter(ch.id as ChapterId)}
                title={
                  unlocked
                    ? `Ch ${ch.romanNumeral}: ${ch.title} (${ch.regionName})`
                    : `Locked · Requires ${ch.minRP.toLocaleString()} RP`
                }
                className={`flex h-8 min-w-[2.25rem] items-center justify-center gap-1 rounded-md border px-2 font-mono-tech text-xs font-medium transition ${
                  isCurrent
                    ? "border-[#ff4f8b]/70 bg-[#ff4f8b]/18 text-white"
                    : unlocked
                    ? "border-slate-600/50 bg-slate-800/70 text-slate-200 hover:border-[#2dd4bf]/60 hover:text-[#2dd4bf]"
                    : "cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-600"
                }`}
              >
                {unlocked ? (
                  ch.id < progress.highestUnlockedChapter ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                  ) : null
                ) : (
                  <Lock className="h-3 w-3" />
                )}
                <span>{ch.romanNumeral}</span>
              </button>
            );
          })}
        </nav>

        {/* Crew & Mission List */}
        <div className="flex items-center gap-2">
          <div
            className="hidden items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-900/70 px-2.5 py-1.5 text-xs text-slate-300 xl:flex"
            title="Simulated local crew session"
          >
            <Users className="h-3.5 w-3.5 text-[#2dd4bf]" />
            <span>{progress.crewName}</span>
          </div>

          <button
            type="button"
            onClick={() => setMissionListOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#2dd4bf]/45 bg-[#2dd4bf]/12 px-3 text-xs font-semibold text-[#2dd4bf] transition hover:bg-[#2dd4bf]/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff4f8b]"
          >
            <List className="h-4 w-4" />
            <span>Missions</span>
            <span className="rounded bg-[#060911]/80 px-1.5 py-0.5 font-mono-tech text-[11px] text-slate-200">
              {solvedCount}/{missions.length}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

