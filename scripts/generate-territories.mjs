import { promises as fs } from "node:fs";
import path from "node:path";
import polylabel from "polylabel";
import * as turf from "@turf/turf";

const OUT_BASE = path.resolve("public/maps/atlas-v1");

// Smooth Catmull-Rom-like subdivision helper for natural coastal curves
function smoothPolyline(pts, subdivisions = 2) {
  if (pts.length < 3 || subdivisions <= 0) return pts;
  let current = pts;
  for (let s = 0; s < subdivisions; s++) {
    const next = [current[0]];
    for (let i = 0; i < current.length - 1; i++) {
      const p0 = current[i];
      const p1 = current[i + 1];
      if (i === 0) {
        next.push([
          Number((0.75 * p0[0] + 0.25 * p1[0]).toFixed(5)),
          Number((0.75 * p0[1] + 0.25 * p1[1]).toFixed(5)),
        ]);
      } else {
        next.push([
          Number((0.75 * p0[0] + 0.25 * p1[0]).toFixed(5)),
          Number((0.75 * p0[1] + 0.25 * p1[1]).toFixed(5)),
        ]);
        next.push([
          Number((0.25 * p0[0] + 0.75 * p1[0]).toFixed(5)),
          Number((0.25 * p0[1] + 0.75 * p1[1]).toFixed(5)),
        ]);
      }
    }
    next.push(current[current.length - 1]);
    current = next;
  }
  return current;
}

function buildRing(...segments) {
  const pts = [];
  for (const seg of segments) {
    for (const p of seg) {
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(prev[0] - p[0], prev[1] - p[1]) > 1e-6) {
        pts.push(p);
      }
    }
  }
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (Math.hypot(first[0] - last[0], first[1] - last[1]) > 1e-6) {
    pts.push(first);
  }
  return pts;
}

// --- Shared interior boundaries (matching real waterways, channels, and roads) ---
// 1. Goose Key <-> Leonida Keys (bridge channel east of Goose Key)
const B_GOOSE_KEYS = smoothPolyline([
  [-0.865, 0.195],
  [-0.85, 0.235],
  [-0.84, 0.265],
  [-0.848, 0.305],
  [-0.875, 0.345],
], 1);

// 2. Goose Key <-> Port Gellhorn (channel north of Goose Key)
const B_GOOSE_GELLHORN = smoothPolyline([
  [-1.06, 0.31],
  [-0.995, 0.345],
  [-0.93, 0.352],
  [-0.875, 0.345],
], 1);

// 3. Leonida Keys <-> Grassrivers (bay channel north of the keys)
const B_KEYS_GRASS = smoothPolyline([
  [-0.875, 0.345],
  [-0.81, 0.355],
  [-0.735, 0.35],
  [-0.66, 0.375],
  [-0.60, 0.415],
], 1);

// 4. Leonida Keys <-> Vice City (southern tip of Vice Beach)
const B_KEYS_VICE = smoothPolyline([
  [-0.60, 0.415],
  [-0.555, 0.445],
  [-0.49, 0.475],
  [-0.41, 0.485],
  [-0.365, 0.465],
], 1);

// 5. Port Gellhorn <-> Grassrivers (western inland river & ridge)
const B_GELLHORN_GRASS = smoothPolyline([
  [-0.875, 0.345],
  [-0.845, 0.425],
  [-0.815, 0.52],
  [-0.82, 0.62],
  [-0.835, 0.725],
], 1);

// 6. Port Gellhorn <-> Ambrosia (northern western ridge)
const B_GELLHORN_AMBROSIA = smoothPolyline([
  [-0.835, 0.725],
  [-0.825, 0.82],
  [-0.84, 0.905],
  [-0.91, 0.945],
  [-0.985, 0.955],
  [-1.035, 0.935],
], 1);

// 7. Grassrivers <-> Vice City (west of Vice International Airport & downtown beltway)
const B_GRASS_VICE = smoothPolyline([
  [-0.60, 0.415],
  [-0.62, 0.50],
  [-0.695, 0.565],
  [-0.725, 0.635],
  [-0.685, 0.725],
], 1);

// 8. Grassrivers <-> Ambrosia (central wetlands-to-lake transition)
const B_GRASS_AMBROSIA = smoothPolyline([
  [-0.835, 0.725],
  [-0.76, 0.735],
  [-0.685, 0.725],
], 1);

// 9. Ambrosia <-> Vice City (north of Downtown & Venetian Bay)
const B_AMBROSIA_VICE = smoothPolyline([
  [-0.685, 0.725],
  [-0.61, 0.775],
  [-0.535, 0.825],
  [-0.455, 0.865],
  [-0.365, 0.885],
], 1);

// --- Outer coastline shelf arcs (hugging the dark-teal coastal shelf of day.pmtiles) ---
const ARC_GOOSE_OUTER = smoothPolyline([
  [-0.865, 0.195],
  [-0.94, 0.185],
  [-1.02, 0.195],
  [-1.07, 0.235],
  [-1.08, 0.28],
  [-1.06, 0.31],
], 1);

const ARC_KEYS_OUTER = smoothPolyline([
  [-0.365, 0.465],
  [-0.375, 0.38],
  [-0.44, 0.29],
  [-0.53, 0.22],
  [-0.65, 0.185],
  [-0.77, 0.185],
  [-0.865, 0.195],
], 1);

const ARC_GELLHORN_OUTER = smoothPolyline([
  [-1.06, 0.31],
  [-1.03, 0.41],
  [-1.06, 0.54],
  [-1.085, 0.67],
  [-1.075, 0.81],
  [-1.035, 0.935],
], 1);

const ARC_AMBROSIA_OUTER = smoothPolyline([
  [-1.035, 0.935],
  [-0.985, 1.045],
  [-0.89, 1.155],
  [-0.76, 1.225],
  [-0.62, 1.235],
  [-0.49, 1.175],
  [-0.40, 1.05],
  [-0.365, 0.885],
], 1);

const ARC_VICE_OUTER = smoothPolyline([
  [-0.365, 0.885],
  [-0.32, 0.77],
  [-0.315, 0.65],
  [-0.33, 0.545],
  [-0.365, 0.465],
], 1);

const TERRITORIES = [
  {
    id: "goose-key",
    name: "Goose Key",
    chapterId: 1,
    ring: buildRing(
      ARC_GOOSE_OUTER,
      B_GOOSE_GELLHORN,
      [...B_GOOSE_KEYS].reverse()
    ),
  },
  {
    id: "leonida-keys",
    name: "Leonida Keys",
    chapterId: 2,
    ring: buildRing(
      B_GOOSE_KEYS,
      B_KEYS_GRASS,
      B_KEYS_VICE,
      ARC_KEYS_OUTER
    ),
  },
  {
    id: "port-gellhorn",
    name: "Port Gellhorn",
    chapterId: 3,
    ring: buildRing(
      ARC_GELLHORN_OUTER,
      [...B_GELLHORN_AMBROSIA].reverse(),
      [...B_GELLHORN_GRASS].reverse(),
      [...B_GOOSE_GELLHORN].reverse()
    ),
  },
  {
    id: "grassrivers",
    name: "Grassrivers",
    chapterId: 4,
    ring: buildRing(
      B_GELLHORN_GRASS,
      B_GRASS_AMBROSIA,
      [...B_GRASS_VICE].reverse(),
      [...B_KEYS_GRASS].reverse()
    ),
  },
  {
    id: "ambrosia",
    name: "Ambrosia",
    chapterId: 5,
    ring: buildRing(
      B_GELLHORN_AMBROSIA,
      ARC_AMBROSIA_OUTER,
      [...B_AMBROSIA_VICE].reverse(),
      [...B_GRASS_AMBROSIA].reverse()
    ),
  },
  {
    id: "vice-city",
    name: "Vice City",
    chapterId: 6,
    ring: buildRing(
      B_GRASS_VICE,
      B_AMBROSIA_VICE,
      ARC_VICE_OUTER,
      [...B_KEYS_VICE].reverse()
    ),
  },
];

const WORLD_RING = buildRing(
  ARC_GOOSE_OUTER,
  ARC_GELLHORN_OUTER,
  ARC_AMBROSIA_OUTER,
  ARC_VICE_OUTER,
  ARC_KEYS_OUTER
);

// GTAVIMap's native grid covers tile (127, 127) at z8. Convert game
// units to normalized Web Mercator before inverting the latitude axis.
function projectDistrict(x, y) {
  const tileSize = 24576;
  const u = (127 + (x + 15872) / tileSize) / 256;
  const v = (127 + (13312 - y) / tileSize) / 256;
  return [360 * u - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * v))) * 180 / Math.PI];
}

async function importDistricts(territories) {
  const source = new URL("./data/gtavimap-regions.json", import.meta.url);
  const groups = JSON.parse(await fs.readFile(source, "utf8"));
  const { markers } = groups.find(group => group.key === "districts");
  const points = [];
  for (const marker of markers) {
    if (marker.title === "Leonida" || marker.title === "Gulf of Leonida") continue;
    const point = turf.point(projectDistrict(marker.x, marker.y));
    const owners = territories.filter(region => turf.booleanPointInPolygon(point, region));
    if (owners.length !== 1) {
      throw new Error(`Expected one campaign territory for ${marker.title}, found ${owners.length}`);
    }
    const { id, chapterId } = owners[0].properties;
    point.properties = {
      id: marker.key,
      name: marker.title,
      chapterId,
      territoryId: id,
      local: !marker.importance,
      minZoom: marker.minZoom,
      maxZoom: marker.maxZoom,
    };
    points.push(point);
  }
  return turf.featureCollection(points);
}

async function main() {
  await fs.mkdir(path.join(OUT_BASE, "geojson"), { recursive: true });
  await fs.mkdir(path.join(OUT_BASE, "styles"), { recursive: true });

  const territoryFeatures = TERRITORIES.map((t) =>
    turf.polygon([t.ring], {
      id: t.id,
      name: t.name,
      chapterId: t.chapterId,
    })
  );

  for (let i = 0; i < territoryFeatures.length; i++) {
    for (let j = i + 1; j < territoryFeatures.length; j++) {
      const inter = turf.intersect(
        turf.featureCollection([territoryFeatures[i], territoryFeatures[j]])
      );
      if (inter && turf.area(inter) > 1e-6) {
        throw new Error(
          `Territory overlap detected between ${TERRITORIES[i].id} and ${TERRITORIES[j].id}`
        );
      }
    }
  }

  const worldPoly = turf.polygon([WORLD_RING]);
  let unionAll = territoryFeatures[0];
  for (let i = 1; i < territoryFeatures.length; i++) {
    unionAll = turf.union(turf.featureCollection([unionAll, territoryFeatures[i]]));
  }
  const leftover = turf.difference(turf.featureCollection([worldPoly, unionAll]));
  if (leftover && turf.area(leftover) > 1e-6) {
    throw new Error(`Territory partition has uncovered gap area=${turf.area(leftover)}`);
  }

  const fogStages = {};
  for (let stage = 1; stage <= 6; stage++) {
    if (stage === 6) {
      fogStages[String(stage)] = turf.featureCollection([]);
      continue;
    }
    let unlocked = territoryFeatures[0];
    for (let k = 1; k < stage; k++) {
      unlocked = turf.union(turf.featureCollection([unlocked, territoryFeatures[k]]));
    }
    const locked = turf.difference(turf.featureCollection([worldPoly, unlocked]));
    if (!locked) {
      throw new Error(`Unexpected empty locked polygon at stage ${stage}`);
    }
    locked.properties = { stage };
    fogStages[String(stage)] = turf.featureCollection([locked]);
  }

  const districtGeoJSON = await importDistricts(territoryFeatures);

  // Draw only shared borders. The offshore arcs are for mask generation only.
  const borders = [
    [B_GOOSE_KEYS, 1, 2], [B_GOOSE_GELLHORN, 1, 3],
    [B_KEYS_GRASS, 2, 4], [B_KEYS_VICE, 2, 6],
    [B_GELLHORN_GRASS, 3, 4], [B_GELLHORN_AMBROSIA, 3, 5],
    [B_GRASS_VICE, 4, 6], [B_GRASS_AMBROSIA, 4, 5], [B_AMBROSIA_VICE, 5, 6],
  ].map(([line, first, last]) => turf.lineString(line, { first, last }));
  // Compute the pole of inaccessibility in the same projection as the map.
  const labels = territoryFeatures.map(region => {
    const [x, y] = polylabel(turf.toMercator(region).geometry.coordinates, 1);
    const anchor = turf.toWgs84(turf.point([x, y], region.properties));
    if (!turf.booleanPointInPolygon(anchor, region)) {
      throw new Error(`Invalid chapter center for ${region.properties.name}`);
    }
    return anchor;
  });

  await fs.writeFile(
    path.join(OUT_BASE, "geojson/territories.geojson"),
    JSON.stringify(turf.featureCollection([...territoryFeatures, ...borders, ...labels]), null, 2)
  );
  await fs.writeFile(
    path.join(OUT_BASE, "geojson/districts.geojson"),
    JSON.stringify(districtGeoJSON, null, 2)
  );
  await fs.writeFile(
    path.join(OUT_BASE, "geojson/fog-masks.json"),
    JSON.stringify(fogStages, null, 2)
  );

  const manifest = {
    id: "atlas-v1",
    version: "1.0.0",
    attribution: "Map imagery: Rockstar Games (local GTAVIMap day.pmtiles)",
    projection: "web-mercator",
    bounds: [
      [-1.40625, 0],
      [0, 1.4061088],
    ],
    initialCenter: [-0.97, 0.27],
    minZoom: 9.5,
    maxZoom: 17,
    nativeMaxZoom: 17,
    styles: {
      night: "/maps/atlas-v1/styles/night.json",
      day: "/maps/atlas-v1/styles/day.json",
    },
    districts: "/maps/atlas-v1/geojson/districts.geojson",
    territories: "/maps/atlas-v1/geojson/territories.geojson",
    fogMasks: "/maps/atlas-v1/geojson/fog-masks.json",
    coordinateSystem: {
      units: "synthetic-web-mercator-degrees",
      transformNote:
        "Synthetic lon [-1.40625, 0], lat [0, 1.4061088] matching day.pmtiles tile pyramid (256px raster JPG, z8-z17).",
    },
  };

  await fs.writeFile(
    path.join(OUT_BASE, "manifest.json"),
    JSON.stringify(manifest, null, 2)
  );

  const makeStyle = (mode) => ({
    version: 8,
    name: mode === "night" ? "Vice Atlas Night" : "Vice Atlas Day",
    sprite: "/maps/atlas-v1/sprites/atlas",
    glyphs: "/maps/atlas-v1/glyphs/{fontstack}/{range}.pbf",
    sources: {
      basemap: {
        type: "raster",
        url:
          mode === "night"
            ? "pmtiles:///maps/atlas-v1/tiles/night.pmtiles"
            : "pmtiles:///maps/atlas-v1/tiles/day.pmtiles",
        tileSize: 256,
        minzoom: 8,
        maxzoom: 17,
        attribution: "Map imagery: Rockstar Games",
      },
    },
    layers: [
      {
        id: "ocean-background",
        type: "background",
        paint: {
          "background-color": mode === "night" ? "#060d18" : "#3a7691",
        },
      },
      {
        id: "basemap-raster",
        type: "raster",
        source: "basemap",
        paint: {
          "raster-brightness-min": 0.0,
          "raster-brightness-max": 1.0,
          "raster-contrast": mode === "night" ? 0.05 : 0.04,
          "raster-saturation": 0.05,
          "raster-fade-duration": 150,
        },
      },
    ],
  });

  await fs.writeFile(
    path.join(OUT_BASE, "styles/night.json"),
    JSON.stringify(makeStyle("night"), null, 2)
  );
  await fs.writeFile(
    path.join(OUT_BASE, "styles/day.json"),
    JSON.stringify(makeStyle("day"), null, 2)
  );

  console.log("Generated Goose Key, Leonida Keys, Port Gellhorn, Grassrivers, Ambrosia, Vice City.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
