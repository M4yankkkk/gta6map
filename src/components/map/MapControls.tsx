import { Maximize2, Minimize2, Minus, Plus } from "lucide-react";

interface MapControlsProps {
  isFullscreen: boolean;
  canFullscreen: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleFullscreen: () => void;
}

export function MapControls({
  isFullscreen,
  canFullscreen,
  onZoomIn,
  onZoomOut,
  onToggleFullscreen,
}: MapControlsProps) {
  return (
    <div
      className="map-tools pointer-events-auto"
      role="group"
      aria-label="Map controls"
    >
      <button
        type="button"
        onClick={onZoomIn}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <Plus />
      </button>
      <button
        type="button"
        onClick={onZoomOut}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <Minus />
      </button>
      {canFullscreen && (
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-pressed={isFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        >
          {isFullscreen ? (
            <Minimize2 />
          ) : (
            <Maximize2 />
          )}
        </button>
      )}
    </div>
  );
}

