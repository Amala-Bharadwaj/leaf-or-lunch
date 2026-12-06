import { geoArea } from "d3-geo";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const out = new URL("../public/data/", import.meta.url);
mkdirSync(out, { recursive: true });

const boroughs = { 1: "MN", 2: "BX", 3: "BK", 4: "QN", 5: "SI" };
const round = (c) => (typeof c[0] === "number" ? [+c[0].toFixed(4), +c[1].toFixed(4)] : c.map(round));
const clockwise = (rings) =>
  geoArea({ type: "Polygon", coordinates: rings }) > 2 * Math.PI ? rings.map((r) => [...r].reverse()) : rings;
const rewind = (g) =>
  g.type === "Polygon" ? { ...g, coordinates: clockwise(g.coordinates) } : { ...g, coordinates: g.coordinates.map(clockwise) };
const geo = JSON.parse(readFileSync(new URL("data/geo/cd.geojson", root)));
const features = geo.features.map((f) => {
  const code = f.properties.BoroCD;
  const n = code % 100;
  const id = n <= 18 ? boroughs[Math.floor(code / 100)] + String(n).padStart(2, "0") : null;
  return { type: "Feature", properties: { id }, geometry: rewind({ type: f.geometry.type, coordinates: round(f.geometry.coordinates) }) };
});
writeFileSync(new URL("geo.json", out), JSON.stringify({ type: "FeatureCollection", features }));

for (const name of ["splits", "districts", "validation"]) {
  const data = JSON.parse(readFileSync(new URL(`exports/${name}.json`, root)));
  writeFileSync(new URL(`${name}.json`, out), JSON.stringify(data));
}
