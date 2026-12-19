import { useOutlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { AtlasLoading, type LoadStage } from "../components/map/AtlasLoading";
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
  const page = useOutlet();
  const showingMap = !page;
  const [visited, setVisited] = useState(showingMap);
  useEffect(() => {
    if (showingMap) setVisited(true);
  }, [showingMap]);

  // Retain the WebGL canvas at viewport size across in-app navigation.
  // Direct links to subpages should not start a map download.
  return (
    <>
      {(showingMap || visited) && (
        <main className="fixed inset-0 overflow-hidden bg-[#060911]"
          inert={!showingMap} style={{ visibility: showingMap ? "visible" : "hidden" }}>
          <CampaignMap active={showingMap} />
        </main>
      )}
      {page}
    </>
  );
}

function CampaignMap({ active }: { active: boolean }) {
  const { data: chapters = [] } = useChapters();
  const { data: progress } = useProgress();
  const { data: missions = [] } = useAvailableMissions();

  const [stage, setStage] = useState<LoadStage>("campaign");
  const [pickMode, setPickMode] = useState(false);
  const [lastPickedCoords, setLastPickedCoords] = useState<
    [number, number] | null
  >(null);

  return (
    <>
      {stage !== "ready" && <AtlasLoading stage={stage} />}
      {progress && chapters.length > 0 && (
        <>
          <MapCanvas
            isLoading={stage !== "ready"}
            onStage={setStage}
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

          {active && <ChapterReveal chapters={chapters} />}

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
        </>
      )}
    </>
  );
}

