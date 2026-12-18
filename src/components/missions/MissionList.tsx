import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ExternalLink, MapPin, Search, X } from "lucide-react";
import { useUIStore } from "../../stores/uiStore";
import type { Category, Chapter, MissionSummary } from "../../types/competition";
import { CategoryBadge } from "../shared/CategoryBadge";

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

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    searchInputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMissionListOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, setMissionListOpen]);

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
    if (window.innerWidth < 768) {
      setMissionListOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Unlocked missions directory"
      onClick={(e) => {
        if (e.target === e.currentTarget) setMissionListOpen(false);
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-400/20 bg-[#090e1a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-bold uppercase tracking-wider text-white">
              Mission Directory
            </h2>
            <p className="text-xs text-slate-400">
              {filtered.length} of {missions.length} unlocked missions shown
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMissionListOpen(false)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white"
            aria-label="Close mission list"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-800 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search unlocked missions or districts…"
              aria-label="Search unlocked missions"
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900/90 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#2dd4bf] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium capitalize transition ${
                  categoryFilter === cat
                    ? "border-[#2dd4bf]/70 bg-[#2dd4bf]/15 text-[#2dd4bf]"
                    : "border-slate-700/70 bg-slate-900/60 text-slate-400 hover:text-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5" role="group" aria-label="Filter by status">
            {(["all", "available", "solved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium capitalize transition ${
                  statusFilter === st
                    ? "border-[#ff4f8b]/70 bg-[#ff4f8b]/15 text-[#ff4f8b]"
                    : "border-slate-700/70 bg-slate-900/60 text-slate-400 hover:text-slate-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <ul className="flex-1 space-y-2 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <li className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center text-sm text-slate-400">
              No unlocked missions match the current filters.
            </li>
          ) : (
            filtered.map((m) => {
              const ch = chapters.find((c) => c.id === m.chapterId);
              return (
                <li
                  key={m.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 transition hover:border-slate-600"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-tech text-[11px] uppercase tracking-wider text-slate-400">
                      Ch {ch?.romanNumeral ?? m.chapterId} · {m.districtName}
                    </span>
                    <span className="font-mono-tech text-xs font-semibold text-[#f5b942]">
                      {m.points} RP
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold uppercase tracking-wide text-slate-100">
                      {m.title}
                    </h3>
                    {m.solved && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald-400"
                        aria-label="Solved"
                      />
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <CategoryBadge category={m.category} />

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectOnMap(m.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-700 px-2.5 text-xs font-medium text-slate-200 hover:border-[#2dd4bf]/60 hover:text-[#2dd4bf]"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Locate
                      </button>
                      <Link
                        to={`/missions/${m.id}`}
                        onClick={() => setMissionListOpen(false)}
                        className="inline-flex h-8 items-center gap-1 rounded-md bg-[#ff4f8b]/18 px-2.5 text-xs font-semibold text-[#ff4f8b] hover:bg-[#ff4f8b]/28"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}

