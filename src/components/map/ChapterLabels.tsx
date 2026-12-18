import { useLayoutEffect, useRef } from "react";
import { Check, Lock } from "lucide-react";
import type { FeatureCollection } from "geojson";
import type { Map as MapLibreMap } from "maplibre-gl";
import type { Chapter, ChapterId, MissionSummary } from "../../types/competition";
import { EXPLORATION_ZOOM } from "./DistrictLayers";
import "./chapter-labels.css";

interface Props {
  map: MapLibreMap;
  territories: FeatureCollection;
  chapters: Chapter[];
  missions: MissionSummary[];
  stage: ChapterId;
}

export function ChapterLabels({ map, territories, chapters, missions, stage }: Props) {
  const layer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = layer.current!;
    const labels = Array.from(container.querySelectorAll("button")).map(button => ({
      button,
      center: [Number(button.dataset.lng), Number(button.dataset.lat)] as [number, number],
    }));
    // Update the six anchors without re-rendering React during camera motion.
    function position() {
      const zoom = map.getZoom();
      const opacity = Math.min(1, Math.max(0, (EXPLORATION_ZOOM - zoom) / 0.25));
      const scale = Math.min(1.15, 0.8 + (zoom - 9.5) * 0.2);
      const { clientWidth, clientHeight } = map.getContainer();
      for (const { button, center } of labels) {
        const { x, y } = map.project(center);
        const alpha = button.disabled ? 1 : opacity;
        button.tabIndex = x >= 0 && x <= clientWidth && y >= 0 && y <= clientHeight ? 0 : -1;
        button.style.opacity = String(alpha);
        button.style.visibility = alpha > 0 ? "visible" : "hidden";
        button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
      }
    }
    position();
    map.on("move", position);
    map.on("resize", position);
    return () => {
      map.off("move", position);
      map.off("resize", position);
    };
  }, [map, territories, chapters, stage]);

  return (
    <div ref={layer} className="pointer-events-none absolute inset-0 overflow-hidden">
      {chapters.map(chapter => {
        const anchor = territories.features.find(f =>
          f.geometry.type === "Point" && f.properties?.chapterId === chapter.id
        );
        if (anchor?.geometry.type !== "Point") return null;
        const center = anchor.geometry.coordinates as [number, number];
        const locked = chapter.id > stage;
        const available = missions.filter(m => m.chapterId === chapter.id);
        const solved = available.filter(m => m.solved).length;
        const complete = available.length > 0 && solved === available.length;
        return (
          <button key={chapter.id} type="button" disabled={locked}
            data-lng={center[0]} data-lat={center[1]}
            aria-current={chapter.id === stage ? "step" : undefined}
            className="map-chapter"
            onClick={() => map.easeTo({ center, zoom: 11.5, duration: 500 })}>
            <span>Chapter {chapter.romanNumeral}</span>
            <strong>{chapter.title}</strong>
            <span>
              {locked ? <><Lock size={12} />{chapter.minRP.toLocaleString()} RP</> :
                complete ? <><Check size={15} className="text-teal-300" />Complete</> :
                available.length ? `${solved}/${available.length} solved` : "Explore"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
