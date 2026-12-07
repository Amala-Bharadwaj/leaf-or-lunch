export type Split = {
  district: string;
  month: string;
  total_tons: number;
  declined: string | null;
  food_tons?: number;
  yard_tons?: number;
  food_share?: number;
  food_share_low?: number;
  food_share_high?: number;
};

export type DistrictSummary = {
  district: string;
  past_leaf_tons_per_year: number | null;
  last_12_months_tons: number;
  months_answered: number;
  food_share_answered_months: number | null;
};

export type GeoFeature = {
  type: "Feature";
  properties: { id: string | null };
  geometry: GeoJSON.Geometry;
};

export const REPO_URL = "https://github.com/Amala-Bharadwaj/leaf-or-lunch";

const BOROUGHS: Record<string, string> = {
  MN: "Manhattan",
  BX: "Bronx",
  BK: "Brooklyn",
  QN: "Queens",
  SI: "Staten Island",
};

export function districtName(id: string) {
  return `${BOROUGHS[id.slice(0, 2)]} ${Number(id.slice(2))}`;
}

export function monthName(month: string, style: "long" | "short" = "long") {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: style, year: "numeric" });
}

export function percent(share: number) {
  return `${Math.round(share * 100)}%`;
}

const LEAF = [76, 175, 50];
const MID = [236, 222, 196];
const LUNCH = [196, 70, 44];

export function shareColor(foodShare: number) {
  const [from, to, t] = foodShare < 0.5 ? [LEAF, MID, foodShare / 0.5] : [MID, LUNCH, (foodShare - 0.5) / 0.5];
  const c = from.map((v, i) => Math.round(v + (to[i] - v) * t));
  return `rgb(${c.join(",")})`;
}

async function load<T>(name: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`);
  return res.json();
}

export async function loadAll() {
  const [splits, districts, geo] = await Promise.all([
    load<Split[]>("splits"),
    load<DistrictSummary[]>("districts"),
    load<{ features: GeoFeature[] }>("geo"),
  ]);
  const months = [...new Set(splits.map((s) => s.month))].sort();
  const byKey = new Map(splits.map((s) => [`${s.district}|${s.month}`, s]));
  return { splits, districts, features: geo.features, months, byKey };
}

export type Data = Awaited<ReturnType<typeof loadAll>>;
