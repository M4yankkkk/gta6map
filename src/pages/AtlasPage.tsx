import { useState } from "react";
import { MapCanvas } from "../components/map/MapCanvas";
import { ChapterHUD } from "../components/chapters/ChapterHUD";
import { ChapterReveal } from "../components/chapters/ChapterReveal";
import { MissionList } from "../components/missions/MissionList";
import { DevToolsPanel } from "../components/shared/DevToolsPanel";
import {
  useAvailableMissions,
  useChapters,
  useProgress,
} from "../hooks/useCompetition";
const SHOW_DEV_TOOLS =
  import.meta.env.DEV || import.meta.env.VITE_DEMO_TOOLS === "true";

export function AtlasPage() {
  const { data: chapters = [] } = useChapters();
  const { data: progress } = useProgress();
  const { data: missions = [] } = useAvailableMissions();

  const [pickMode, setPickMode] = useState(false);
  const [lastPickedCoords, setLastPickedCoords] = useState<
    [number, number] | null
  >(null);

  if (!progress || chapters.length === 0) {
    return (
      <main className="flex h-full w-full items-center justify-center bg-[#060911]">
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#2dd4bf]">
          Loading Operation Sundown…
        </p>
      </main>
    );
  }

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#060911]">
      <MapCanvas
        chapters={chapters}
        highestUnlockedChapter={progress.highestUnlockedChapter}
        missions={missions}
        devPickMode={SHOW_DEV_TOOLS && pickMode}
        onPickCoordinates={(coords) => setLastPickedCoords(coords)}
      />

      <ChapterHUD
        chapters={chapters}
        progress={progress}
        missions={missions}
      />

      <ChapterReveal chapters={chapters} />

      <MissionList missions={missions} chapters={chapters} />

      {SHOW_DEV_TOOLS && (
        <DevToolsPanel
          chapters={chapters}
          progress={progress}
          pickMode={pickMode}
          lastPickedCoords={lastPickedCoords}
          onTogglePickMode={() => setPickMode((v) => !v)}
        />
      )}
    </main>
  );
}

