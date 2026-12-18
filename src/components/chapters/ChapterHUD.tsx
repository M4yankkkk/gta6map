import { useRef, useState } from "react";
import { BookOpen, Check, ChevronDown, ChevronUp, Crosshair, Lock, Menu, Moon, Sun, Users, X } from "lucide-react";
import { getNextChapterProgress } from "../../lib/progression/eligibility";
import { useUIStore } from "../../stores/uiStore";
import type { Chapter, MissionSummary, Progress } from "../../types/competition";
import "./hud.css";

interface ChapterHUDProps {
  chapters: Chapter[];
  progress: Progress;
  missions: MissionSummary[];
}

function MapGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M1 1.5 11 5v17.5L1 19zm12 3.5 10-3.5V19l-10 3.5z" />
    </svg>
  );
}

export function ChapterHUD({ chapters, progress, missions }: ChapterHUDProps) {
  const { setMissionListOpen, requestFocusChapter, setSelectedMissionId, mapTheme, toggleMapTheme } = useUIStore();
  const [expanded, setExpanded] = useState(false);
  const [panel, setPanel] = useState<"Intel" | "Crew">("Intel");
  const dock = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = progress.highestUnlockedChapter;
  const current = chapters.find(c => c.id === stage);
  const { nextChapter, remainingRP, percent } = getNextChapterProgress(stage, progress.totalRP, chapters);
  const solved = missions.filter(m => m.solved).length;

  function focus(chapter: Chapter) {
    dock.current?.hidePopover();
    setSelectedMissionId(null);
    requestFocusChapter(chapter.id);
    setExpanded(false);
    dialog.current?.close();
  }

  function showPanel(name: typeof panel) {
    setPanel(name);
    setExpanded(false);
    dialog.current?.showModal();
  }

  function openMissions() {
    dock.current?.hidePopover();
    setExpanded(false);
    setSelectedMissionId(null);
    setMissionListOpen(true);
  }

  const actions = [
    { icon: MapGlyph, label: "Map", run: () => current && focus(current) },
    { icon: Crosshair, label: "Missions", run: openMissions },
    { icon: BookOpen, label: "Intel", run: () => showPanel("Intel") },
    { icon: Users, label: "Crew", run: () => showPanel("Crew") },
    { icon: mapTheme === "night" ? Sun : Moon, label: mapTheme === "night" ? "Day mode" : "Night mode", run: toggleMapTheme },
  ];

  return (
    <>
      <header className="atlas-brand">
        <h1><img src="/sherlocked.png" width="1660" height="248" alt="SHERLOCKED 3.0" /></h1>
        <p>Operation Sundown</p>
      </header>

      <nav className="hud-glass atlas-rail" aria-label="Map navigation" data-expanded={expanded}>
        <button aria-expanded={expanded} aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
          onClick={() => setExpanded(!expanded)}>
          {expanded ? <X /> : <Menu />}<span>Close</span>
        </button>
        {actions.map(({ icon: Icon, label, run }) => (
          <button key={label} aria-label={label} onClick={run} aria-current={label === "Map" ? "page" : undefined}>
            <Icon /><span>{label}</span>
          </button>
        ))}
      </nav>

      <button className="hud-glass progress-toggle" popoverTarget="campaign-progress">
        Progress <ChevronUp size={17} strokeWidth={3} />
      </button>
      <section ref={dock} id="campaign-progress" popover="auto" className="hud-glass chapter-dock" aria-label="Campaign progress">
        <div className="flex items-center justify-between gap-2">
          <button popoverTarget="campaign-progress" popoverTargetAction="hide" aria-label="Collapse progress"
            className="grid size-8 shrink-0 place-items-center">
            <ChevronDown size={18} strokeWidth={3} />
          </button>
          <h2 className="mr-auto font-display truncate text-lg font-bold uppercase tracking-wide">
            <span>Ch {current?.romanNumeral}</span> · {current?.title}
          </h2>
          <button className="flex items-center gap-1.5 text-xs text-slate-200" onClick={openMissions}>
            <Crosshair size={14} /> <span>{solved}/{missions.length}</span> solved
          </button>
        </div>
        <nav aria-label="Campaign chapters">
          {chapters.map(ch => (
            <button key={ch.id} aria-disabled={ch.id > stage} aria-current={ch.id === stage ? "step" : undefined}
              aria-label={`Chapter ${ch.romanNumeral}, ${ch.title}, ${ch.regionName}, ${ch.minRP} RP`}
              onClick={() => ch.id <= stage && focus(ch)}>
              {ch.id < stage ? <Check size={14} /> : ch.id > stage ? <Lock size={12} /> : null}
              {ch.romanNumeral}
              <span role="tooltip">{ch.regionName} · {ch.title}<br />{ch.minRP.toLocaleString()} RP</span>
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3 font-mono-tech text-[11px] text-slate-300">
          <strong className="whitespace-nowrap text-amber-300">{progress.totalRP.toLocaleString()} RP</strong>
          <progress aria-label="Chapter unlock progress" max={100} value={percent} />
          {progress.campaignComplete ? "Campaign complete" : !nextChapter ? "Final chapter" :
            remainingRP ? `${remainingRP.toLocaleString()} RP to Ch ${nextChapter.romanNumeral}` : "RP target reached"}
        </div>
      </section>

      <dialog ref={dialog} className="hud-glass atlas-panel" aria-label={panel}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold uppercase">{panel === "Crew" ? progress.crewName : "Chapter intel"}</h2>
            <button className="p-2" aria-label="Close" onClick={() => dialog.current?.close()}><X size={18} /></button>
          </div>
          {panel === "Crew" && <p className="mb-4 text-sm text-amber-300">{progress.totalRP.toLocaleString()} RP · {solved} missions solved</p>}
          {chapters.map(ch => {
            const local = missions.filter(m => m.chapterId === ch.id);
            return (
              <button key={ch.id} disabled={ch.id > stage} onClick={() => focus(ch)}
                className="block w-full border-t border-white/10 py-3 text-left text-sm enabled:hover:text-teal-300 disabled:text-slate-400">
                <strong>{ch.romanNumeral} · {ch.regionName}</strong>
                {ch.id > stage ? <span className="float-right">{ch.minRP.toLocaleString()} RP</span> :
                  panel === "Crew" ? <span className="float-right">{local.filter(m => m.solved).length}/{local.length}</span> :
                  <span className="mt-1 block text-xs leading-relaxed text-slate-300">{ch.introduction}</span>}
              </button>
            );
          })}
        </div>
      </dialog>
    </>
  );
}
