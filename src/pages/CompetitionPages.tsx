import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Copy, Crown, Lock, LogOut, Search, Trophy, Users } from "lucide-react";
import { useAvailableMissions, useChapters, useProgress } from "../hooks/useCompetition";
import { activePlayer, directory, leaveDemo } from "../lib/competition/demoAccounts";
import { readStoredProgress } from "../lib/competition/mockAdapter";
import { useUIStore } from "../stores/uiStore";
import type { Progress } from "../types/competition";
import { LocationImage } from "../components/missions/LocationImage";
import "./competition.css";

const city: [number, number] = [-0.5, 0.65];
const sampleCrews = [
  ["Night Shift", 4350, 20], ["Ghost Protocol", 3920, 18], ["Black Tide", 3450, 17],
  ["Palm Syndicate", 2850, 15], ["Null Island", 2300, 13], ["Low Voltage", 1850, 11],
  ["Root Canal", 1400, 9], ["Dead Drop", 850, 6], ["Side Channel", 450, 4],
] as const;

function standings(progress: Progress) {
  const others = directory().crews.filter(c => c.id !== progress.crewId).map(c => readStoredProgress(c.id));
  const rows = [
    ...sampleCrews.map(([name, rp, solved]) => ({ name, rp, solved, own: false })),
    ...[progress, ...others].map(p => ({
      name: p.crewName, rp: p.totalRP, solved: p.solvedMissionIds.length, own: p.crewId === progress.crewId,
    })),
  ].sort((a, b) => b.rp - a.rp);
  return rows.map(row => ({ ...row, rank: rows.findIndex(r => r.rp === row.rp) + 1 }));
}

export function CompetitionLayout({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  const player = activePlayer();
  return (
    <main className={compact ? "mission-page competition auth-screen" : "mission-page competition"}>
      {!compact && <div className="mission-backdrop"><LocationImage position={city} zoom={11} /></div>}
      <div className={compact ? "mx-auto max-w-[440px]" : "mx-auto max-w-[940px]"}>
        <nav className="mb-4 flex items-center justify-between gap-3 text-sm font-semibold">
          <Link to="/" className="flex h-10 items-center gap-2 hover:text-pink-300"><ArrowLeft size={17} /> Back to Map</Link>
          {!compact && (player ?
            <button className="flex items-center gap-2 hover:text-pink-300" onClick={() => {
              leaveDemo();
              window.location.replace("/");
            }}><LogOut size={16} />Log out</button> :
            <div className="flex items-center gap-4">
              <Link to="/login" className="hover:text-pink-300">Log in</Link>
              <Link to="/register" className="mission-action px-4">Register</Link>
            </div>)}
        </nav>
        {children}
      </div>
    </main>
  );
}

function Stats({ progress }: { progress: Progress }) {
  const rows = standings(progress);
  const own = rows.find(row => row.own)!;
  return (
    <div className="crew-stats">
      <div><strong>#{own.rank}</strong><span>Crew rank</span></div>
      <div><strong className="text-amber-300">{own.rp.toLocaleString()}</strong><span>Total RP</span></div>
      <div><strong>{own.solved}</strong><span>Solved</span></div>
    </div>
  );
}

function InviteCode({ code }: { code: string }) {
  const [message, setMessage] = useState("");
  return (
    <details className="mt-5">
      <summary className="cursor-pointer text-sm font-semibold text-pink-200">Invite a member</summary>
      <p className="my-3 text-sm text-slate-300">Use this code with Join crew when registering another demo player in this browser.</p>
      <button className="mission-action w-full font-mono-tech" onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setMessage("Code copied");
        } catch { setMessage("Select the code to copy it manually."); }
      }}><Copy size={14} /><span className="select-all">{code}</span></button>
      <p role="status" className="mt-1 text-xs text-teal-300">{message}</p>
    </details>
  );
}

export function CrewPage() {
  const { data: progress } = useProgress();
  const { data: missions = [] } = useAvailableMissions();
  const { data: chapters = [] } = useChapters();
  const focus = useUIStore(s => s.requestFocusChapter);
  const navigate = useNavigate();
  const player = activePlayer();
  if (!progress) return <CompetitionLayout>Loading crew…</CompetitionLayout>;
  const members = player ? directory().players.filter(p => p.crewId === progress.crewId).map(p => p.name) : ["Guest"];

  return (
    <CompetitionLayout>
      <article className="mission-sheet">
        <header className="text-center">
          <p className="mission-meta flex items-center justify-center gap-2"><Users size={14} /> My crew · Local demo</p>
          <h1 className="mission-title mt-2 text-4xl sm:text-5xl">{progress.crewName}</h1>
          <Stats progress={progress} />
        </header>
        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          <section>
            <h2 className="mission-section">Members</h2>
            {members.map((name, index) => {
              const solves = missions.filter(m => m.solved && (progress.solvedBy?.[m.id] ?? members[0]) === name);
              return (
                <div className="crew-row" key={name}>
                  <span className="crew-avatar">{name.slice(0, 2).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <strong>{name} {name === (player?.name ?? "Guest") && <small className="text-pink-200">· You</small>}</strong>
                    <div className="mission-meta flex items-center gap-1">{index === 0 && <Crown size={12} />} {index === 0 ? "Captain" : "Member"} · {solves.length} solved</div>
                  </div>
                  <span className="font-mono-tech text-xs text-amber-300">{solves.reduce((sum, m) => sum + m.points, 0).toLocaleString()} RP</span>
                </div>
              );
            })}
            {player ? <InviteCode code={player.crewId} /> :
              <p className="my-4 text-sm leading-relaxed text-slate-300">Playing as a guest. <Link className="text-pink-200 underline" to="/register">Register</Link> to start a new crew or join one in this browser. Your guest progress stays separate.</p>}
            <Link className="mission-action mt-6 h-11 text-sm" to="/leaderboard"><Trophy size={16} /> View leaderboard <ArrowRight size={16} /></Link>
          </section>
          <section>
            <h2 className="mission-section">Chapter progress</h2>
            {chapters.map(ch => {
              const local = missions.filter(m => m.chapterId === ch.id);
              const count = local.filter(m => m.solved).length;
              const locked = ch.id > progress.highestUnlockedChapter;
              return (
                <button className="crew-row w-full text-left enabled:hover:text-pink-200 disabled:text-slate-400"
                  key={ch.id} disabled={locked} onClick={() => {
                    useUIStore.getState().setSelectedMissionId(null);
                    focus(ch.id);
                    navigate("/");
                  }}>
                  <span className="w-6 font-mono-tech text-xs">{ch.romanNumeral}</span>
                  <span className="flex-1 font-medium">{ch.title}</span>
                  <span className="font-mono-tech text-xs">{locked ? ch.minRP.toLocaleString() + " RP" : count + "/" + local.length}</span>
                  {locked ? <Lock size={14} /> : count && count === local.length ? <Check size={14} className="text-teal-300" /> : <ChevronRight size={14} />}
                </button>
              );
            })}
          </section>
        </div>
      </article>
    </CompetitionLayout>
  );
}

export function LeaderboardPage() {
  const { data: progress } = useProgress();
  const [query, setQuery] = useState("");
  if (!progress) return <CompetitionLayout>Loading leaderboard…</CompetitionLayout>;
  const rows = standings(progress);
  const results = rows.filter(r => r.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <CompetitionLayout>
      <article className="mission-sheet">
        <header className="text-center">
          <p className="mission-meta flex items-center justify-center gap-2"><Trophy size={14} /> Operation Sundown · Demo standings</p>
          <h1 className="mission-title mt-2 text-4xl sm:text-5xl">Leaderboard</h1>
          <Stats progress={progress} />
        </header>
        <div className="mb-4 flex items-center justify-between gap-3">
          <label className="relative min-w-0">
            <Search className="absolute top-3.5 left-3 text-slate-400" size={16} />
            <input className="mission-input w-full pr-2 pl-9" type="search" aria-label="Search crews" placeholder="Search crews" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          <Link to="/crew" className="mission-action h-11 shrink-0 px-4 text-sm"><Users size={15} /> My crew</Link>
        </div>
        <table className="standings">
          <thead><tr><th>Rank</th><th>Crew</th><th>Solved</th><th>RP</th></tr></thead>
          <tbody>
            {results.map((row, index) => (
              <tr key={index} data-own={row.own}>
                <td>{row.rank <= 3 && <Trophy size={14} />} {row.rank}</td>
                <th scope="row">{row.name} {row.own && <span className="text-xs text-pink-200">· You</span>}</th>
                <td>{row.solved}</td><td>{row.rp.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!results.length && <p className="p-6 text-center text-sm">No matching crews. <button className="text-pink-200 underline" onClick={() => setQuery("")}>Clear search</button></p>}
      </article>
    </CompetitionLayout>
  );
}
