import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Compass, Flag, Loader2 } from "lucide-react";
import { useSubmitFlag } from "../../hooks/useCompetition";
import { useUIStore } from "../../stores/uiStore";
import type { Chapter, ChapterId, SubmitResult } from "../../types/competition";

interface FlagSubmissionProps {
  missionId: string;
  solved: boolean;
  chapters: Chapter[];
}

export function FlagSubmission({
  missionId,
  solved,
  chapters,
}: FlagSubmissionProps) {
  const [flagInput, setFlagInput] = useState("");
  const [lastResult, setLastResult] = useState<SubmitResult | null>(null);
  const submitMutation = useSubmitFlag(missionId);
  const requestFocusChapter = useUIStore((s) => s.requestFocusChapter);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!flagInput.trim() || submitMutation.isPending) return;
    const res = await submitMutation.mutateAsync(flagInput);
    setLastResult(res);
    if (res.status === "correct") {
      setFlagInput("");
    }
  };

  const unlockedChapterObj =
    lastResult?.status === "correct" && lastResult.newlyUnlockedChapters.length > 0
      ? chapters.find(
          (c) =>
            c.id ===
            lastResult.newlyUnlockedChapters[
              lastResult.newlyUnlockedChapters.length - 1
            ]
        )
      : null;

  return (
    <section
      className="mt-6 border-t border-white/10 pt-5"
      aria-labelledby="flag-submit-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="flag-submit-heading"
          className="mission-section flex items-center gap-2"
        >
          <Flag className="h-4 w-4 text-[#ff9fc6]" />
          Flag Submission
        </h2>
        <span className="font-mono-tech text-[11px] text-slate-400">
          Demo flag: <code className="text-pink-200">DEMO&#123;solve&#125;</code>
        </span>
      </div>

      {solved && lastResult?.status !== "correct" ? (
        <div className="mt-4 flex items-center gap-2.5 rounded border border-emerald-400/35 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>
            Mission already solved. Points have been credited to your crew.
          </span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <label htmlFor="flag-input" className="sr-only">
            Mission flag
          </label>
          <input
            id="flag-input"
            type="text"
            value={flagInput}
            onChange={(e) => setFlagInput(e.target.value)}
            placeholder="Enter flag (e.g. DEMO{solve})"
            disabled={solved || submitMutation.isPending}
            className="mission-input px-3 font-mono-tech disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={solved || submitMutation.isPending || !flagInput.trim()}
            className="mission-action h-11 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying…</span>
              </>
            ) : (
              <span>Submit Flag</span>
            )}
          </button>
        </form>
      )}

      <div className="mt-3 empty:hidden" aria-live="polite">
        {lastResult?.status === "correct" && (
          <div className="space-y-3 rounded border border-emerald-400/40 bg-emerald-500/12 p-4 text-sm text-emerald-200">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <span>
                Flag accepted! +{lastResult.pointsAwarded} RP awarded (Total:{" "}
                {lastResult.progress.totalRP.toLocaleString()} RP).
              </span>
            </div>

            {unlockedChapterObj && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#ff4f8b]/40 bg-[#090e1a]/80 p-3">
                <div>
                  <p className="font-mono-tech text-xs uppercase tracking-wider text-[#ff9fc6]">
                    New Chapter Unlocked
                  </p>
                  <p className="font-display text-lg font-bold uppercase text-white">
                    Ch {unlockedChapterObj.romanNumeral} ·{" "}
                    {unlockedChapterObj.title} ({unlockedChapterObj.regionName})
                  </p>
                </div>
                <Link
                  to="/"
                  onClick={() =>
                    requestFocusChapter(unlockedChapterObj.id as ChapterId)
                  }
                  className="inline-flex h-10 items-center gap-1.5 rounded bg-[#2dd4bf] px-3.5 text-xs font-bold uppercase tracking-wider text-[#060911] hover:bg-[#5eead4]"
                >
                  <Compass className="h-4 w-4" />
                  Explore Chapter {unlockedChapterObj.romanNumeral}
                </Link>
              </div>
            )}
          </div>
        )}

        {lastResult && lastResult.status !== "correct" && (
          <div className="flex items-center gap-2 rounded border border-rose-400/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{lastResult.message}</span>
          </div>
        )}
      </div>
    </section>
  );
}

