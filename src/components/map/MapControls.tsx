import { Compass, Maximize2, Minimize2, Minus, Moon, Plus, Sun } from "lucide-react";
import type { MapTheme } from "../../types/atlas";

interface MapControlsProps {
  theme: MapTheme;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
  onToggleTheme: () => void;
  onToggleFullscreen: () => void;
}

export function MapControls({
  theme,
  isFullscreen,
  canFullscreen,
  onZoomIn,
  onZoomOut,
  onRecenter,
  onToggleTheme,
  onToggleFullscreen,
}: MapControlsProps) {
  const btnClass =
    "flex h-11 w-11 items-center justify-center rounded-lg border border-slate-400/20 bg-[#090e1a]/88 text-slate-100 shadow-lg backdrop-blur-md transition-colors hover:border-[#2dd4bf]/60 hover:text-[#2dd4bf] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff4f8b]";

  return (
    <div
      className="pointer-events-auto flex flex-col gap-2"
      role="group"
      aria-label="Map controls"
    >
      <button
        type="button"
        onClick={onZoomIn}
        className={btnClass}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onZoomOut}
        className={btnClass}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <Minus className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onRecenter}
        className={btnClass}
        aria-label="Focus current chapter"
        title="Focus current chapter"
      >
        <Compass className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onToggleTheme}
        className={btnClass}
        aria-label={`Switch to ${theme === "night" ? "day" : "night"} map style`}
        title={`Switch to ${theme === "night" ? "day" : "night"} map style`}
      >
        {theme === "night" ? (
          <Sun className="h-4 w-4 text-[#f5b942]" />
        ) : (
          <Moon className="h-4 w-4 text-[#2dd4bf]" />
        )}
      </button>
      {canFullscreen && (
        <button
          type="button"
          onClick={onToggleFullscreen}
          className={btnClass}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        >
          {isFullscreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </button>
      )}
    </div>
  );
}

