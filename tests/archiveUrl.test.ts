import { afterEach, expect, it, vi } from "vitest";
import { archiveUrl } from "../src/lib/map/archiveUrl";

afterEach(() => vi.unstubAllEnvs());

it("uses the configured archive for each theme without MapLibre's prefix", () => {
  vi.stubEnv("VITE_PMTILES_URL", " https://tiles.example/day.pmtiles ");
  vi.stubEnv("VITE_NIGHT_PMTILES_URL", "pmtiles://https://tiles.example/night.pmtiles");
  expect(archiveUrl("day")).toBe("https://tiles.example/day.pmtiles");
  expect(archiveUrl("night")).toBe("https://tiles.example/night.pmtiles");
});

it("preserves local and style-specific paths when overrides are empty", () => {
  vi.stubEnv("VITE_PMTILES_URL", " ");
  expect(archiveUrl("day")).toBe("/maps/atlas-v1/tiles/day.pmtiles");
  expect(archiveUrl("day", "pmtiles:///custom/day.pmtiles")).toBe("/custom/day.pmtiles");
});
