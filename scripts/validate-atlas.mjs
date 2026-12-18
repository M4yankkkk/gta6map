import { promises as fs } from "node:fs";
import path from "node:path";
import * as turf from "@turf/turf";
import { PMTiles } from "pmtiles";

const ATLAS_DIR = path.resolve("public/maps/atlas-v1");

async function main() {
  const manifest = JSON.parse(
    await fs.readFile(path.join(ATLAS_DIR, "manifest.json"), "utf8")
  );
  const territories = JSON.parse(
    await fs.readFile(path.join(ATLAS_DIR, "geojson/territories.geojson"), "utf8")
  );
  const districts = JSON.parse(
    await fs.readFile(path.join(ATLAS_DIR, "geojson/districts.geojson"), "utf8")
  );
  const fogMasks = JSON.parse(
    await fs.readFile(path.join(ATLAS_DIR, "geojson/fog-masks.json"), "utf8")
  );
  const chapters = JSON.parse(
    await fs.readFile(path.resolve("src/data/chapters.json"), "utf8")
  );
  const missions = JSON.parse(
    await fs.readFile(path.resolve("src/data/missions.mock.json"), "utf8")
  );

  // 1. Validate PMTiles archive
  const pmtilesPath = path.join(ATLAS_DIR, "tiles/day.pmtiles");
  const fh = await fs.open(pmtilesPath, "r");
  try {
    const p = new PMTiles({
      getKey: () => "day.pmtiles",
      async getBytes(offset, length) {
        const buf = Buffer.alloc(length);
        const { bytesRead } = await fh.read(buf, 0, length, offset);
        return { data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + bytesRead) };
      },
    });
    const header = await p.getHeader();
    if (header.specVersion !== 3) {
      throw new Error(`Expected PMTiles v3, got ${header.specVersion}`);
    }
    const sampleTile = await p.getZxy(10, 509, 510);
    if (!sampleTile || sampleTile.data.byteLength === 0) {
      throw new Error("Sample z10 tile missing in day.pmtiles");
    }
    console.log(
      `[OK] day.pmtiles v${header.specVersion} z${header.minZoom}-z${header.maxZoom}, z10 sample=${sampleTile.data.byteLength}B`
    );
  } finally {
    await fh.close();
  }

  // 2. Validate fog mask stages 1..6
  for (let stage = 1; stage <= 6; stage++) {
    const fc = fogMasks[String(stage)];
    if (!fc || fc.type !== "FeatureCollection") {
      throw new Error(`Missing fog mask for stage ${stage}`);
    }
    if (stage < 6 && fc.features.length === 0) {
      throw new Error(`Expected non-empty fog mask at stage ${stage}`);
    }
    if (stage === 6 && fc.features.length !== 0) {
      throw new Error(`Expected empty fog mask at stage 6`);
    }
  }
  console.log("[OK] Fog masks validated for stages 1..6");

  // 3. Validate 6 chapters and 29 missions
  if (chapters.length !== 6) {
    throw new Error(`Expected 6 chapters, got ${chapters.length}`);
  }
  if (missions.length !== 29) {
    throw new Error(`Expected 29 missions, got ${missions.length}`);
  }

  const [[minLon, minLat], [maxLon, maxLat]] = manifest.bounds;
  for (const m of missions) {
    const [lon, lat] = m.position.coordinates;
    if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat) {
      throw new Error(`Mission ${m.id} coordinates [${lon}, ${lat}] outside manifest bounds`);
    }
    const terr = territories.features.find((f) => f.properties.id === m.territoryId);
    if (!terr) {
      throw new Error(`Mission ${m.id} references unknown territory ${m.territoryId}`);
    }
    if (!turf.booleanPointInPolygon(turf.point([lon, lat]), terr)) {
      throw new Error(
        `Mission ${m.id} [${lon}, ${lat}] is outside its territory ${m.territoryId}`
      );
    }
  }

  for (const d of districts.features) {
    const terr = territories.features.find(
      (f) => f.properties.id === d.properties.territoryId
    );
    if (!terr || terr.properties.chapterId !== d.properties.chapterId || !turf.booleanPointInPolygon(d, terr)) {
      throw new Error(`District ${d.properties.id} outside territory`);
    }
  }

  console.log(
    `[OK] Validated ${chapters.length} chapters, ${missions.length} missions, and ${districts.features.length} districts`
  );
}

main().catch((err) => {
  console.error("Atlas validation failed:", err);
  process.exit(1);
});

