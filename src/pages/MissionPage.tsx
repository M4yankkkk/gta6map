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
import { LocationImage } from "../components/missions/LocationImage";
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
                className="inline-block max-w-full rounded bg-slate-800 px-1.5 py-0.5 font-mono-tech text-xs text-[#ff9fc6]"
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
      <main className="flex min-h-screen items-center justify-center bg-[#0e1418] p-6">
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#ff9fc6]">
          Loading mission dossier…
        </p>
      </main>
    );
  }

  if (isError || !mission) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#0e1418] px-6 text-center">
        <div className="max-w-md rounded-md bg-[#151c21] p-8 shadow-2xl">
          <Lock className="mx-auto h-10 w-10 text-[#ff4f8b]" />
          <h1 className="mission-title mt-4 text-3xl">
            Mission Unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            This mission does not exist or belongs to a classified chapter that
            has not been unlocked yet.
          </p>
          <Link
            to="/"
            className="mission-action mx-auto mt-6 w-fit px-5 text-sm"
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
    <main className="mission-page">
      <div className="mission-backdrop">
        <LocationImage position={mission.position.coordinates} zoom={11} />
      </div>
      <div className="mx-auto max-w-[980px]">
        <nav className="mb-4 flex items-center justify-between gap-3 text-sm font-semibold">
          <Link to="/" className="flex h-10 items-center gap-2 hover:text-pink-300">
            <ArrowLeft size={17} /> Back to Map
          </Link>
          {progress && <span className="mission-meta">Crew <b className="ml-1 text-amber-300">{progress.totalRP.toLocaleString()} RP</b></span>}
        </nav>
        <article className="mission-sheet">
          <header className="border-b border-white/10 pb-6 text-center">
            <h1 className="mission-title text-4xl sm:text-5xl">{mission.title}</h1>
            <p className="mission-meta mt-2">Chapter {chapter?.romanNumeral ?? mission.chapterId} · {mission.districtName}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <CategoryBadge category={mission.category} />
              <DifficultyBadge difficulty={mission.difficulty} />
              <span className="font-mono-tech text-sm text-amber-300">{mission.points} RP</span>
              {mission.isFinale && <span className="mission-meta">Final Operation</span>}
              {mission.solved && <span className="flex items-center gap-1 text-sm text-teal-300"><CheckCircle2 size={15} />Solved</span>}
            </div>
          </header>
          <div className="mission-columns">
            <section className="min-w-0">
              <h2 className="mission-section">Briefing</h2>
              <p className="mt-2 text-base leading-relaxed font-medium">{mission.briefing}</p>
              <div className="mt-4 space-y-3">{renderSafeMarkdownParagraphs(mission.description)}</div>
              {mission.connectionInfo && (
                <div className="mission-resource mt-5">
                  <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-wider text-slate-400">
                    <Terminal className="h-3.5 w-3.5 text-[#ff9fc6]" />
                    Simulated Target Endpoint
                  </div>
                  <code className="mt-1 block font-mono-tech text-sm text-[#ff9fc6]">
                    {mission.connectionInfo}
                  </code>
                </div>
              )}

              {mission.attachments.length > 0 && (
                <div className="mt-5 space-y-2">
                  <h2 className="mission-section">
                    Mission Attachments
                  </h2>
                  <div className="space-y-2">
                    {mission.attachments.map((att) => {
                      const expanded = openAttachmentId === att.id;
                      return (
                        <div
                          key={att.id}
                          className="mission-resource"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-200">
                              <FileText className="h-4 w-4 text-[#ff9fc6]" />
                              <span className="font-mono-tech text-xs break-all">{att.name}</span>
                              {att.sizeLabel && (
                                <span className="text-xs text-slate-400">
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
                                aria-expanded={expanded}
                                className="rounded border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-pink-300/60 hover:text-[#ff9fc6]"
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
                  <h2 className="mission-section">
                    Intel Hints
                  </h2>
                  {mission.hints.map((hint) => {
                    const open = Boolean(openHintIds[hint.id]);
                    return (
                      <div
                        key={hint.id}
                        className="mission-resource"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenHintIds((prev) => ({
                              ...prev,
                              [hint.id]: !open,
                            }))
                          }
                          aria-expanded={open}
                          className="flex w-full items-center justify-between gap-2 text-left text-sm font-medium text-slate-200"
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
                          <div className="mt-2 border-t border-slate-800 pt-2 text-sm text-slate-300">
                            {renderSafeMarkdownParagraphs(hint.content)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            <div className="mission-tools min-w-0">
              <figure className="mission-location">
                <LocationImage position={mission.position.coordinates} zoom={14} />
                <figcaption className="mission-meta">{mission.districtName}</figcaption>
              </figure>
              <FlagSubmission key={mission.id} missionId={mission.id} solved={mission.solved} chapters={chapters} />
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
