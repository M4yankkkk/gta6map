import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ArrowRight, MapPin, Search, X } from "lucide-react";
import { useUIStore } from "../../stores/uiStore";
import type { Category, Chapter, MissionSummary } from "../../types/competition";
import { CategoryBadge, DifficultyBadge, getCategoryLabel } from "../shared/CategoryBadge";

interface MissionListProps {
  missions: MissionSummary[];
  chapters: Chapter[];
}

const CATEGORIES: Array<Category | "all"> = [
  "all",
  "web",
  "crypto",
  "forensics",
  "rev",
  "pwn",
  "osint",
  "misc",
];

export function MissionList({ missions, chapters }: MissionListProps) {
  const isOpen = useUIStore((s) => s.isMissionListOpen);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const categoryFilter = useUIStore((s) => s.categoryFilter);
  const statusFilter = useUIStore((s) => s.statusFilter);
  const setMissionListOpen = useUIStore((s) => s.setMissionListOpen);
  const setSearchQuery = useUIStore((s) => s.setSearchQuery);
  const setCategoryFilter = useUIStore((s) => s.setCategoryFilter);
  const setStatusFilter = useUIStore((s) => s.setStatusFilter);
  const setSelectedMissionId = useUIStore((s) => s.setSelectedMissionId);

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!isOpen || !element) return;
    element.showModal();
    return () => element.close();
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return missions.filter((m) => {
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (statusFilter === "available" && m.solved) return false;
      if (statusFilter === "solved" && !m.solved) return false;
      if (
        q &&
        !m.title.toLowerCase().includes(q) &&
        !m.districtName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [missions, categoryFilter, statusFilter, searchQuery]);

  if (!isOpen) return null;

  const handleSelectOnMap = (id: string) => {
    setSelectedMissionId(id);
    setMissionListOpen(false);
  };

  return (
    <dialog ref={dialog} className="mission-directory" aria-labelledby="directory-title"
      onCancel={() => setMissionListOpen(false)}
      onClick={e => { if (e.target === e.currentTarget) setMissionListOpen(false); }}>
      <div className="flex h-full flex-col">
        <header className="px-5 pt-5 pb-3">
          <button className="absolute top-2 right-2 grid size-10 place-items-center hover:text-pink-300"
            onClick={() => setMissionListOpen(false)} aria-label="Close mission list"><X size={18} /></button>
          <h2 id="directory-title" className="mission-title text-center text-3xl">Mission Directory</h2>
          <p className="mission-meta mt-1 text-center" aria-live="polite">
            {filtered.length} of {missions.length} unlocked missions
          </p>
          <div className="relative mt-5">
            <Search className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" size={16} />
            <input type="search" className="mission-input w-full pr-3 pl-10" placeholder="Search missions or districts"
              aria-label="Search unlocked missions" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex gap-1" role="group" aria-label="Filter by status">
              {(["all", "available", "solved"] as const).map(status => (
                <button key={status} className="mission-tab" aria-pressed={statusFilter === status}
                  onClick={() => setStatusFilter(status)}>{status}</button>
              ))}
            </div>
            <select className="min-w-0 rounded border border-white/15 bg-[#10161a] px-1.5 py-2 text-xs"
              aria-label="Filter by category" value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value as typeof categoryFilter)}>
              {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat === "all" ? "All categories" : getCategoryLabel(cat)}</option>)}
            </select>
          </div>
        </header>
        <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain bg-black/25 p-3">
          {!filtered.length && (
            <li className="p-6 text-center text-sm text-slate-300">
              No missions match these filters.
              <button className="mission-action mx-auto mt-4 px-5" onClick={() => {
                setSearchQuery(""); setStatusFilter("all"); setCategoryFilter("all");
              }}>Clear filters</button>
            </li>
          )}
          {filtered.map(m => (
            <li key={m.id} className="mission-row">
              <div className="flex items-center justify-between gap-2">
                <h3 className="mission-title text-[22px]">{m.title}</h3>
                <span className="flex shrink-0 items-center gap-2 font-mono-tech text-xs text-amber-300">
                  {m.solved && <CheckCircle2 size={16} className="text-teal-300" aria-label="Solved" />}
                  {m.points} RP
                </span>
              </div>
              <p className="mission-meta">Ch {chapters.find(c => c.id === m.chapterId)?.romanNumeral} · {m.districtName}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5"><CategoryBadge category={m.category} /><DifficultyBadge difficulty={m.difficulty} /></div>
                <div className="ml-auto flex items-center gap-3 text-xs">
                  <button className="flex h-9 items-center gap-1 text-slate-200 hover:text-pink-300"
                    onClick={() => handleSelectOnMap(m.id)}><MapPin size={14} />Locate</button>
                  <Link className="mission-action px-3" to={`/missions/${m.id}`} onClick={() => setMissionListOpen(false)}>
                    Open <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
