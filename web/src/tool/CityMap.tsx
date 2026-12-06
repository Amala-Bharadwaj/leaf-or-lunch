import { geoMercator, geoPath } from "d3-geo";
import { useMemo, useState } from "react";
import { type Data, districtName, percent, shareColor } from "../data";

const W = 640;
const H = 640;

export function HatchDefs() {
  return (
    <defs>
      <pattern id="declined" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="7" height="7" fill="#d9c6a3" />
        <line x1="0" y1="0" x2="0" y2="7" stroke="#5c4636" strokeWidth="2.2" />
      </pattern>
      <pattern id="unserved" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="#f4ead6" />
        <circle cx="3" cy="3" r="0.9" fill="#5c4636" opacity="0.5" />
      </pattern>
    </defs>
  );
}

type Props = {
  data: Data;
  month: string;
  selected: string;
  onSelect: (id: string) => void;
};

export default function CityMap({ data, month, selected, onSelect }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const { paths } = useMemo(() => {
    const features = data.features;
    const projection = geoMercator().fitSize([W, H], { type: "FeatureCollection", features } as GeoJSON.FeatureCollection);
    const path = geoPath(projection);
    return { paths: features.map((f) => ({ id: f.properties.id, d: path(f) ?? "" })) };
  }, [data.features]);

  const fillFor = (id: string | null) => {
    if (!id) return "#cbb995";
    const s = data.byKey.get(`${id}|${month}`);
    if (!s) return "url(#unserved)";
    if (s.declined) return "url(#declined)";
    return shareColor(s.food_share!);
  };

  const hovered = hover ? data.byKey.get(`${hover}|${month}`) : undefined;
  const ordered = [...paths].sort((a, b) => Number(a.id === selected) - Number(b.id === selected));

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Map of New York City community districts colored by estimated food share of compost">
        <HatchDefs />
        {ordered.map(({ id, d }, i) => (
          <path
            key={`${id ?? "park"}-${i}`}
            d={d}
            fill={fillFor(id)}
            stroke={id === selected ? "#2a1d14" : "#f4ead6"}
            strokeWidth={id === selected ? 3 : 0.9}
            strokeLinejoin="round"
            className={id ? "cursor-pointer transition-[filter] duration-150 hover:brightness-110" : ""}
            onClick={id ? () => onSelect(id) : undefined}
            onMouseEnter={id ? () => setHover(id) : undefined}
            onMouseLeave={id ? () => setHover(null) : undefined}
          />
        ))}
      </svg>
      {hover && (
        <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-ink/90 px-3 py-2 text-sm text-paper-light shadow-lg">
          <div className="font-display text-lg leading-none tracking-wide">{districtName(hover)}</div>
          <div className="tabular mt-1">
            {!hovered
              ? "No compost service this month"
              : hovered.declined
                ? "No split given"
                : `${percent(hovered.food_share!)} food, ${percent(1 - hovered.food_share!)} yard`}
          </div>
        </div>
      )}
    </div>
  );
}
