import { addProtocol, removeProtocol, setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";

let registeredProtocol: Protocol | null = null;
let workerConfigured = false;

/**
 * Configures the MapLibre worker URL (required for Vite pre-bundling)
 * and registers the PMTiles protocol once per application lifetime.
 * Safe under React Strict Mode and Vite HMR.
 */
export function ensurePmtilesProtocol(): void {
  if (!workerConfigured) {
    setWorkerUrl(maplibreWorkerUrl);
    workerConfigured = true;
  }
  if (registeredProtocol) return;
  const protocol = new Protocol();
  addProtocol("pmtiles", protocol.tile);
  registeredProtocol = protocol;
}

export function resetPmtilesProtocolForTests(): void {
  if (!registeredProtocol) return;
  try {
    removeProtocol("pmtiles");
  } catch {
    // Ignore if already removed
  }
  registeredProtocol = null;
}
