import { useState } from "react";
import { Copy, Crosshair, RotateCcw, Wrench } from "lucide-react";
import { useDemoControls } from "../../hooks/useCompetition";
import type { Chapter, ChapterId, Progress } from "../../types/competition";

interface DevToolsPanelProps {
  chapters: Chapter[];
  progress: Progress;
  pickMode: boolean;
  lastPickedCoords: [number, number] | null;
  onTogglePickMode: () => void;
}

export function DevToolsPanel({
  chapters,
  progress,
  pickMode,
  lastPickedCoords,
  onTogglePickMode,
}: DevToolsPanelProps) {
  const [open, setOpen] = useState(false);
  const [rpInput, setRpInput] = useState(String(progress.totalRP));
  const [copied, setCopied] = useState(false);
  const demo = useDemoControls();

  const handleCopyCoords = () => {
    if (!lastPickedCoords) return;
    navigator.clipboard
      ?.writeText(JSON.stringify(lastPickedCoords))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      })
      .catch(() => {});
  };

  return (
    <div className="fixed bottom-10 left-4 z-30 hidden md:block">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#090e1a]/90 px-3 font-mono-tech text-xs text-amber-300 shadow-lg backdrop-blur-md hover:border-amber-300"
        >
          <Wrench className="h-3.5 w-3.5" />
          Dev Tools
        </button>
      ) : (
        <div className="w-76 rounded-xl border border-amber-400/40 bg-[#090e1a]/95 p-3.5 text-xs shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-mono-tech font-semibold uppercase tracking-wider text-amber-300">
              Dev / Demo Controls
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              Hide
            </button>
          </div>

          <div className="mt-3 space-y-3">
            <div>
              <label className="block text-[11px] text-slate-400">
                Set Mock RP
              </label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={rpInput}
                  onChange={(e) => setRpInput(e.target.value)}
                  className="h-8 w-full rounded border border-slate-700 bg-slate-900 px-2 font-mono-tech text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => demo.setRP(Number(rpInput) || 0)}
                  className="rounded bg-amber-500/20 px-2.5 font-medium text-amber-200 hover:bg-amber-500/30"
                >
                  Apply
                </button>
              </div>
            </div>

            <div>
              <span className="block text-[11px] text-slate-400">
                Preview Chapter
              </span>
              <div className="mt-1 grid grid-cols-6 gap-1">
                {chapters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => demo.setChapter(ch.id as ChapterId)}
                    className={`h-7 rounded border font-mono-tech ${
                      progress.highestUnlockedChapter === ch.id
                        ? "border-[#ff4f8b] bg-[#ff4f8b]/20 text-white"
                        : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {ch.romanNumeral}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onTogglePickMode}
                className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded border px-2 font-medium ${
                  pickMode
                    ? "border-[#2dd4bf] bg-[#2dd4bf]/20 text-[#2dd4bf]"
                    : "border-slate-700 bg-slate-900 text-slate-300"
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                {pickMode ? "Picking Coords…" : "Pick Coords"}
              </button>
              <button
                type="button"
                onClick={() => demo.reset()}
                className="inline-flex h-8 items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2.5 font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            {lastPickedCoords && (
              <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-950 px-2 py-1.5 font-mono-tech text-[11px] text-[#2dd4bf]">
                <span>{JSON.stringify(lastPickedCoords)}</span>
                <button
                  type="button"
                  onClick={handleCopyCoords}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
                >
                  <Copy className="h-3 w-3" />
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

