import { Fragment, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  HelpCircle,
  Lock,
  Terminal,
} from "lucide-react";
import {
  useChapters,
  useMissionDetail,
  useProgress,
} from "../hooks/useCompetition";
import { CategoryBadge, DifficultyBadge } from "../components/shared/CategoryBadge";
import { FlagSubmission } from "../components/missions/FlagSubmission";

function renderSafeMarkdownParagraphs(text: string) {
  return text.split("\n\n").map((block, i) => {
    const parts = block.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <p key={i} className="text-sm leading-relaxed text-slate-300">
        {parts.map((part, idx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={idx} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith("`") && part.endsWith("`")) {
            return (
              <code
                key={idx}
                className="rounded bg-slate-800 px-1.5 py-0.5 font-mono-tech text-xs text-[#2dd4bf]"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <Fragment key={idx}>{part}</Fragment>;
        })}
      </p>
    );
  });
}

export function MissionPage() {
  const { missionId } = useParams<{ missionId: string }>();
  const { data: chapters = [] } = useChapters();
  const { data: progress } = useProgress();
  const { data: mission, isLoading, isError } = useMissionDetail(missionId);
  const [openHintIds, setOpenHintIds] = useState<Record<string, boolean>>({});
  const [openAttachmentId, setOpenAttachmentId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#060911] p-6">
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#2dd4bf]">
          Loading mission dossier…
        </p>
      </main>
    );
  }

  if (isError || !mission) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#060911] px-6 text-center">
        <div className="max-w-md rounded-2xl border border-slate-700/60 bg-[#0b1120] p-8 shadow-2xl">
          <Lock className="mx-auto h-10 w-10 text-[#ff4f8b]" />
          <h1 className="mt-4 font-display text-2xl font-bold uppercase tracking-wide text-white">
            Mission Unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            This mission does not exist or belongs to a classified chapter that
            has not been unlocked yet.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-[#2dd4bf] px-5 text-sm font-bold text-[#060911] hover:bg-[#5eead4]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Map
          </Link>
        </div>
      </main>
    );
  }

  const chapter = chapters.find((c) => c.id === mission.chapterId);

  return (
    <main className="min-h-screen bg-[#060911] px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-[#0b1120] px-3.5 text-sm font-medium text-slate-200 transition hover:border-[#2dd4bf]/60 hover:text-[#2dd4bf]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Map
          </Link>

          {progress && (
            <div className="font-mono-tech text-xs text-slate-400">
              Crew RP:{" "}
              <span className="font-semibold text-[#f5b942]">
                {progress.totalRP.toLocaleString()} RP
              </span>
            </div>
          )}
        </div>

        <article className="rounded-2xl border border-slate-700/60 bg-[#0b1120]/95 p-6 shadow-2xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-tech text-xs uppercase tracking-widest text-[#2dd4bf]">
              Chapter {chapter?.romanNumeral ?? mission.chapterId} ·{" "}
              {mission.districtName}
            </span>
            {mission.solved && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Solved
              </span>
            )}
          </div>

          <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-wide text-white sm:text-4xl">
            {mission.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <CategoryBadge category={mission.category} />
            <DifficultyBadge difficulty={mission.difficulty} />
            <span className="rounded-md border border-[#f5b942]/35 bg-[#f5b942]/10 px-2.5 py-0.5 font-mono-tech text-xs font-semibold text-[#f5b942]">
              {mission.points} RP
            </span>
            {mission.isFinale && (
              <span className="rounded-md border border-purple-400/40 bg-purple-500/15 px-2.5 py-0.5 font-mono-tech text-xs font-semibold uppercase text-purple-300">
                Final Operation
              </span>
            )}
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-800 pt-5">
            <p className="text-base font-medium text-slate-100">
              {mission.briefing}
            </p>
            <div className="space-y-3">
              {renderSafeMarkdownParagraphs(mission.description)}
            </div>
          </div>

          {mission.connectionInfo && (
            <div className="mt-5 rounded-xl border border-slate-700/70 bg-[#060911] p-3.5">
              <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-wider text-slate-400">
                <Terminal className="h-3.5 w-3.5 text-[#2dd4bf]" />
                Simulated Target Endpoint
              </div>
              <code className="mt-1 block font-mono-tech text-sm text-[#2dd4bf]">
                {mission.connectionInfo}
              </code>
            </div>
          )}

          {mission.attachments.length > 0 && (
            <div className="mt-5 space-y-2">
              <h2 className="font-mono-tech text-xs uppercase tracking-wider text-slate-400">
                Mission Attachments
              </h2>
              <div className="space-y-2">
                {mission.attachments.map((att) => {
                  const expanded = openAttachmentId === att.id;
                  return (
                    <div
                      key={att.id}
                      className="rounded-xl border border-slate-800 bg-[#060911]/80 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm text-slate-200">
                          <FileText className="h-4 w-4 text-[#2dd4bf]" />
                          <span className="font-mono-tech">{att.name}</span>
                          {att.sizeLabel && (
                            <span className="text-xs text-slate-500">
                              ({att.sizeLabel})
                            </span>
                          )}
                        </div>
                        {att.previewContent && (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenAttachmentId(expanded ? null : att.id)
                            }
                            className="rounded border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-[#2dd4bf]/60 hover:text-[#2dd4bf]"
                          >
                            {expanded ? "Hide" : "Inspect"}
                          </button>
                        )}
                      </div>
                      {expanded && att.previewContent && (
                        <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-black/50 p-3 font-mono-tech text-xs text-slate-300">
                          {att.previewContent}
                        </pre>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mission.hints.length > 0 && (
            <div className="mt-5 space-y-2">
              <h2 className="font-mono-tech text-xs uppercase tracking-wider text-slate-400">
                Intel Hints
              </h2>
              {mission.hints.map((hint) => {
                const open = Boolean(openHintIds[hint.id]);
                return (
                  <div
                    key={hint.id}
                    className="rounded-xl border border-slate-800 bg-[#060911]/70 p-3"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenHintIds((prev) => ({
                          ...prev,
                          [hint.id]: !open,
                        }))
                      }
                      className="flex w-full items-center justify-between text-left text-sm font-medium text-slate-200"
                    >
                      <span className="flex items-center gap-2">
                        <HelpCircle className="h-4 w-4 text-[#f5b942]" />
                        {hint.title}
                      </span>
                      <span className="font-mono-tech text-xs text-slate-400">
                        {open ? "Hide" : "Reveal"}
                      </span>
                    </button>
                    {open && hint.content && (
                      <p className="mt-2 border-t border-slate-800 pt-2 text-sm text-slate-300">
                        {hint.content}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <FlagSubmission
          missionId={mission.id}
          solved={mission.solved}
          chapters={chapters}
        />
      </div>
    </main>
  );
}

