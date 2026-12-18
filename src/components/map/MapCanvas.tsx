import { ChapterLabels } from "./ChapterLabels";
import { MissionPreview } from "../missions/MissionPreview";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AttributionControl,
  Map as MapLibreMap,
  Popup,
  type ErrorEvent,
  type GeoJSONSource,
  type MapLayerMouseEvent,
  type MapMouseEvent,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AlertTriangle, List, RefreshCw } from "lucide-react";
import { ensurePmtilesProtocol } from "../../lib/map/pmtilesProtocol";
import {
  loadAtlasGeoAssets,
  loadAtlasManifest,
  loadAtlasStyle,
  type LoadedAtlasAssets,
} from "../../lib/map/styleLoader";
import { useUIStore } from "../../stores/uiStore";
import type { Chapter, ChapterId, MissionSummary } from "../../types/competition";
import {
  addDistrictAndTerritoryLayers,
  updateUnlockedDistrictFilter,
} from "./DistrictLayers";
import {
  addMissionLayers,
  MISSIONS_CLUSTER_LAYER_ID,
  MISSIONS_SOURCE_ID,
  MISSIONS_SYMBOL_LAYER_ID,
  updateMissionMarkers,
  updateMissionSelection,
} from "./MissionLayers";
import { addTerritoryFogLayers } from "./TerritoryFog";
import { MapControls } from "./MapControls";

interface MapCanvasProps {
  chapters: Chapter[];
  highestUnlockedChapter: ChapterId;
  missions: MissionSummary[];
  devPickMode?: boolean;
  onPickCoordinates?: (coords: [number, number]) => void;
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

export function MapCanvas({
  chapters,
  highestUnlockedChapter,
  missions,
  devPickMode = false,
  onPickCoordinates,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const assetsRef = useRef<LoadedAtlasAssets | null>(null);
  const hoverPopupRef = useRef<Popup | null>(null);
  const isReadyRef = useRef(false);
  const currentThemeRef = useRef<"night" | "day">("night");

  // Keep latest reactive props in refs for MapLibre event callbacks
  const missionsRef = useRef(missions);
  const chapterRef = useRef(highestUnlockedChapter);
  const selectedIdRef = useRef<string | null>(null);
  const devPickRef = useRef(devPickMode);
  const onPickRef = useRef(onPickCoordinates);

  missionsRef.current = missions;
  chapterRef.current = highestUnlockedChapter;
  devPickRef.current = devPickMode;
  onPickRef.current = onPickCoordinates;

  const selectedMissionId = useUIStore((s) => s.selectedMissionId);
  const mapTheme = useUIStore((s) => s.mapTheme);
  const savedCamera = useUIStore((s) => s.savedCamera);
  const focusChapterRequest = useUIStore((s) => s.focusChapterRequest);
  const setSelectedMissionId = useUIStore((s) => s.setSelectedMissionId);
  const setSavedCamera = useUIStore((s) => s.setSavedCamera);
  const setMissionListOpen = useUIStore((s) => s.setMissionListOpen);
  const requestFocusChapter = useUIStore((s) => s.requestFocusChapter);

  selectedIdRef.current = selectedMissionId;

  const [webglSupported] = useState(() => isWebGLAvailable());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const canFullscreen =
    typeof document !== "undefined" && Boolean(document.fullscreenEnabled);

  const applyCustomLayers = useCallback((map: MapLibreMap) => {
    const assets = assetsRef.current;
    if (!assets) return;

    addDistrictAndTerritoryLayers(
      map,
      assets.territories,
      assets.districts,
      chapterRef.current
    );
    addTerritoryFogLayers(map, assets, chapterRef.current);
    addMissionLayers(map, missionsRef.current, selectedIdRef.current);
  }, []);

  const focusOnChapter = useCallback(
    (chapterId: ChapterId, immediate = false) => {
      const map = mapRef.current;
      const ch = chapters.find((c) => c.id === chapterId);
      if (!map || !ch) return;
      const useImmediate = immediate || prefersReducedMotion();
      map.fitBounds(ch.focusBounds, {
        padding: { top: 112, right: 58, bottom: 154, left: 78 },
        duration: useImmediate ? 0 : 750,
      });
    },
    [chapters]
  );

  // Initialize MapLibre once
  useEffect(() => {
    if (!webglSupported || !containerRef.current) return;
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    ensurePmtilesProtocol();

    (async () => {
      try {
        const manifest = await loadAtlasManifest();
        const [assets, initialStyle] = await Promise.all([
          loadAtlasGeoAssets(manifest),
          loadAtlasStyle(manifest, mapTheme),
        ]);
        if (cancelled || !containerRef.current) return;

        assetsRef.current = assets;
        currentThemeRef.current = mapTheme;

        const map = new MapLibreMap({
          container: containerRef.current,
          style: initialStyle,
          center: savedCamera?.center ?? manifest.initialCenter,
          zoom: savedCamera?.zoom ?? 12.2,
          minZoom: manifest.minZoom,
          maxZoom: manifest.maxZoom,
          maxBounds: manifest.bounds,
          renderWorldCopies: false,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          maxPitch: 0,
          attributionControl: false,
        });

        map.addControl(
          new AttributionControl({ compact: true }),
          "bottom-left"
        );

        const hoverPopup = new Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 16,
          className: "vice-hover-popup",
        });
        hoverPopupRef.current = hoverPopup;

        map.on("load", () => {
          if (cancelled) return;
          applyCustomLayers(map);
          isReadyRef.current = true;
          setIsLoading(false);

          if (!savedCamera) {
            focusOnChapter(chapterRef.current, true);
          }
        });

        map.on("error", (ev: ErrorEvent) => {
          // Only surface fatal source/tile errors, ignore transient aborted requests
          const msg = ev?.error?.message ?? "";
          if (msg && !msg.includes("AbortError")) {
            setIsLoading(false);
            setLoadError(msg);
          }
        });

        // Mission symbol click
        map.on("click", MISSIONS_SYMBOL_LAYER_ID, (e: MapLayerMouseEvent) => {
          if (devPickRef.current) return;
          const feature = e.features?.[0];
          const id = feature?.properties?.id as string | undefined;
          if (id) {
            setSelectedMissionId(id);
          }
        });

        // Cluster click -> zoom in
        map.on("click", MISSIONS_CLUSTER_LAYER_ID, async (e: MapLayerMouseEvent) => {
          const feature = e.features?.[0];
          const clusterId = feature?.properties?.cluster_id as number | undefined;
          const source = map.getSource(MISSIONS_SOURCE_ID) as
            | GeoJSONSource
            | undefined;
          if (!source || clusterId === undefined || feature?.geometry.type !== "Point") {
            return;
          }
          try {
            const zoom = await source.getClusterExpansionZoom(clusterId);
            const coords = feature.geometry.coordinates as [number, number];
            if (prefersReducedMotion()) {
              map.jumpTo({ center: coords, zoom });
            } else {
              map.easeTo({ center: coords, zoom, duration: 400 });
            }
          } catch {
            // Ignore cluster zoom failure
          }
        });

        // Dev coordinate picker or click-empty-map deselect
        map.on("click", (e: MapMouseEvent) => {
          if (devPickRef.current && onPickRef.current) {
            const coords: [number, number] = [
              Number(e.lngLat.lng.toFixed(4)),
              Number(e.lngLat.lat.toFixed(4)),
            ];
            onPickRef.current(coords);
            return;
          }
          const hits = map.queryRenderedFeatures(e.point, {
            layers: [MISSIONS_SYMBOL_LAYER_ID, MISSIONS_CLUSTER_LAYER_ID],
          });
          if (hits.length === 0 && selectedIdRef.current) {
            setSelectedMissionId(null);
          }
        });

        // Desktop hover preview
        map.on("mouseenter", MISSIONS_SYMBOL_LAYER_ID, (e: MapLayerMouseEvent) => {
          map.getCanvas().style.cursor = "pointer";
          const feature = e.features?.[0];
          if (!feature || feature.geometry.type !== "Point") return;
          if (selectedIdRef.current) return;
          const mission = missionsRef.current.find(m => m.id === feature.properties?.id);
          if (!mission) return;

          const card = document.createElement("div");
          const title = document.createElement("div");
          title.className = "font-display text-xl font-bold uppercase tracking-wide text-[#ff9fc6]";
          title.textContent = mission.title;
          const details = document.createElement("div");
          details.className = "mt-1 flex items-center justify-center gap-2 font-mono-tech text-[11px] uppercase text-slate-300";
          details.textContent = mission.category;
          const reward = document.createElement("span");
          reward.className = "text-amber-300";
          reward.textContent = `${mission.points} RP`;
          details.append(reward);
          if (mission.solved) {
            const status = document.createElement("span");
            status.className = "text-teal-300";
            status.textContent = "Solved";
            details.append(status);
          }
          card.append(title, details);
          hoverPopup
            .setLngLat(mission.position.coordinates)
            .setDOMContent(card)
            .addTo(map);
        });

        map.on("mouseleave", MISSIONS_SYMBOL_LAYER_ID, () => {
          map.getCanvas().style.cursor = devPickRef.current ? "crosshair" : "";
          hoverPopup.remove();
        });

        map.on("mouseenter", MISSIONS_CLUSTER_LAYER_ID, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", MISSIONS_CLUSTER_LAYER_ID, () => {
          map.getCanvas().style.cursor = devPickRef.current ? "crosshair" : "";
        });

        map.on("moveend", () => {
          const c = map.getCenter();
          setSavedCamera({
            center: [c.lng, c.lat],
            zoom: map.getZoom(),
          });
        });

        mapRef.current = map;

        const ro = new ResizeObserver(() => {
          map.resize();
        });
        ro.observe(containerRef.current);

        return () => {
          ro.disconnect();
        };
      } catch (err) {
        if (!cancelled) {
          setIsLoading(false);
          setLoadError(
            err instanceof Error ? err.message : "Failed to initialize atlas"
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      isReadyRef.current = false;
      hoverPopupRef.current?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Intentionally initialize once per mount/retryToken
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webglSupported, retryToken]);

  // Cursor hint in dev pick mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = devPickMode ? "crosshair" : "";
  }, [devPickMode]);

  // Theme switch (night <-> day) preserving all custom layers & state
  useEffect(() => {
    const map = mapRef.current;
    const assets = assetsRef.current;
    if (!map || !assets || !isReadyRef.current) return;
    if (currentThemeRef.current === mapTheme) return;

    currentThemeRef.current = mapTheme;
    loadAtlasStyle(assets.manifest, mapTheme)
      .then((nextStyle) => {
        map.once("style.load", () => {
          applyCustomLayers(map);
        });
        map.setStyle(nextStyle);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : "Failed to switch theme");
      });
  }, [mapTheme, applyCustomLayers]);

  // Update fog mask & unlocked district labels on chapter progression
  useEffect(() => {
    const map = mapRef.current;
    const assets = assetsRef.current;
    if (!map || !assets || !isReadyRef.current) return;

    updateUnlockedDistrictFilter(map, highestUnlockedChapter);
    addTerritoryFogLayers(map, assets, highestUnlockedChapter);
  }, [highestUnlockedChapter]);

  // Keep the marker hit targets stable when only the selection changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isReadyRef.current) return;
    updateMissionMarkers(map, missions);
  }, [missions]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isReadyRef.current) return;
    updateMissionSelection(map, missions, selectedMissionId);
  }, [missions, selectedMissionId]);

  const selectedMission = missions.find(m => m.id === selectedMissionId);
  useEffect(() => {
    if (selectedMissionId) hoverPopupRef.current?.remove();
  }, [selectedMissionId]);

  // Handle explicit chapter focus requests (HUD pills / reveal banner)
  useEffect(() => {
    if (!focusChapterRequest || !isReadyRef.current) return;
    focusOnChapter(focusChapterRequest);
    requestFocusChapter(null);
  }, [focusChapterRequest, focusOnChapter, requestFocusChapter, isLoading]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!canFullscreen) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => { });
    } else {
      document.documentElement.requestFullscreen().catch(() => { });
    }
  };

  if (!webglSupported) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#060911] px-6 text-center">
        <AlertTriangle className="mb-3 h-10 w-10 text-[#f5b942]" />
        <h2 className="font-display text-2xl font-bold uppercase tracking-wider text-slate-100">
          WebGL Map Unavailable
        </h2>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          Your browser environment does not expose a WebGL context. You can still
          browse all unlocked missions and submit flags using the Mission List.
        </p>
        <button
          type="button"
          onClick={() => setMissionListOpen(true)}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#ff4f8b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#ff669b]"
        >
          <List className="h-4 w-4" />
          Open Mission List
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#060d18]">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Vice City CTF Interactive Campaign Map"
      />

      {!isLoading && mapRef.current && assetsRef.current && (
        <ChapterLabels
          map={mapRef.current}
          territories={assetsRef.current.territories}
          chapters={chapters}
          missions={missions}
          stage={highestUnlockedChapter}
        />
      )}

      {!isLoading && mapRef.current && selectedMission && (
        <MissionPreview
          key={selectedMission.id}
          map={mapRef.current}
          mission={selectedMission}
          chapters={chapters}
          onClose={() => setSelectedMissionId(null)}
        />
      )}

      {isLoading && (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#060911]/75 backdrop-blur-xs"
          role="status"
          aria-live="polite"
        >
          <div className="rounded-xl border border-slate-400/20 bg-[#090e1a]/90 px-5 py-3 font-mono-tech text-xs uppercase tracking-widest text-[#2dd4bf]">
            Initializing SHERLOCKED 3.0…
          </div>
        </div>
      )}

      {loadError && (
        <div
          className="absolute bottom-14 left-4 z-20 flex max-w-sm items-start gap-3 rounded-xl border border-amber-400/35 bg-[#090e1a]/95 p-3.5 text-xs text-slate-200 shadow-2xl"
          role="alert"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f5b942]" />
          <div className="flex-1">
            <p className="font-semibold text-amber-200">Map asset warning</p>
            <p className="mt-1 text-slate-400">{loadError}</p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => setRetryToken((t) => t + 1)}
                className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 font-medium text-slate-100 hover:bg-slate-700"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
              <button
                type="button"
                onClick={() => setMissionListOpen(true)}
                className="inline-flex items-center gap-1 rounded bg-[#ff4f8b]/20 px-2.5 py-1 font-medium text-[#ff4f8b] hover:bg-[#ff4f8b]/30"
              >
                <List className="h-3 w-3" />
                Mission List
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute right-2 bottom-40 z-20 md:right-5 md:bottom-8">
        <MapControls
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onZoomIn={() => mapRef.current?.zoomIn({ duration: prefersReducedMotion() ? 0 : 220 })}
          onZoomOut={() => mapRef.current?.zoomOut({ duration: prefersReducedMotion() ? 0 : 220 })}
          onToggleFullscreen={handleToggleFullscreen}
        />
      </div>
    </div>
  );
}
