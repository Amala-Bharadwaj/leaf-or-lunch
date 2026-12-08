import CountUp from "../components/rb/CountUp";
import SpotlightCard from "../components/rb/SpotlightCard";
import { type Split, districtName, monthName, percent } from "../data";
import { HatchDefs } from "./CityMap";

const REASONS: Record<string, string> = {
  "range wider than 40 points":
    "The model's range for the food share is wider than 40 percentage points, so a single number would mislead.",
  "January includes Christmas trees":
    "January tons now include Christmas trees, which the model cannot separate from food.",
  "first months of service": "This district had only just started curbside compost, and its first three months are not stable enough to split.",
  "failed the yardless check":
    "This Manhattan district failed the check that a district with almost no yards should show almost no yard waste.",
};

function Bin({ split }: { split?: Split }) {
  const top = 30;
  const bottom = 196;
  const height = bottom - top;
  const answered = split && !split.declined;
  const foodTop = answered ? bottom - height * split.food_share! : bottom;
  const lowY = answered ? bottom - height * split.food_share_low! : 0;
  const highY = answered ? bottom - height * split.food_share_high! : 0;
  return (
    <svg viewBox="0 0 160 210" className="h-full w-full" aria-hidden="true">
      <HatchDefs />
      <defs>
        <clipPath id="bin-body">
          <path d="M22 30 H138 L128 196 Q127 202 120 202 H40 Q33 202 32 196 Z" />
        </clipPath>
        <pattern id="leaves" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
          <rect width="22" height="22" fill="#4caf32" />
          <path d="M11 3 C5 8 5 14 11 19 C17 14 17 8 11 3 Z" fill="#7cc443" />
          <path d="M11 4 V19" stroke="#256b1a" strokeWidth="0.8" />
        </pattern>
      </defs>
      <g clipPath="url(#bin-body)">
        {!split && <rect x="0" y="0" width="160" height="210" fill="url(#unserved)" />}
        {split?.declined && <rect x="0" y="0" width="160" height="210" fill="url(#declined)" />}
        {answered && (
          <>
            <rect x="0" y={top} width="160" height={foodTop - top} fill="url(#leaves)" />
            <rect x="0" y={foodTop} width="160" height={bottom - foodTop + 10} fill="#d63c22" />
            <rect x="0" y={highY} width="160" height={Math.max(lowY - highY, 1)} fill="#f4ead6" opacity="0.28" />
            <line x1="0" x2="160" y1={highY} y2={highY} stroke="#2a1d14" strokeDasharray="4 3" strokeWidth="1.4" />
            <line x1="0" x2="160" y1={lowY} y2={lowY} stroke="#2a1d14" strokeDasharray="4 3" strokeWidth="1.4" />
          </>
        )}
        {[50, 80, 110].map((x) => (
          <line key={x} x1={x} x2={x} y1="30" y2="202" stroke="#2a1d14" strokeOpacity="0.12" strokeWidth="5" />
        ))}
      </g>
      <path d="M22 30 H138 L128 196 Q127 202 120 202 H40 Q33 202 32 196 Z" fill="none" stroke="#2a1d14" strokeWidth="3" />
      <rect x="12" y="16" width="136" height="16" rx="5" fill="#3a2a1f" />
      <rect x="62" y="8" width="36" height="10" rx="4" fill="#3a2a1f" />
    </svg>
  );
}

export default function ResultCard({ district, month, split }: { district: string; month: string; split?: Split }) {
  const answered = split && !split.declined;
  return (
    <SpotlightCard
      theme="light"
      spotlightColor="rgba(76, 175, 50, 0.28)"
      className="!rounded-2xl !p-5 sm:!p-6"
      style={{ "--spotlight-card-surface": "#f4ead6" } as React.CSSProperties}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-4xl leading-none font-extrabold tracking-wide uppercase">{districtName(district)}</h2>
          <p className="mt-1 text-ink-soft">{monthName(month)}</p>
        </div>
        {split && <p className="tabular text-right text-sm text-ink-soft">{split.total_tons.toLocaleString("en-US")} tons collected</p>}
      </div>

      <div className="mt-4 grid grid-cols-[7.5rem_1fr] items-center gap-5 sm:grid-cols-[9rem_1fr]">
        <div className="h-40 sm:h-48">
          <Bin split={split} />
        </div>
        <div aria-live="polite">
          {answered ? (
            <>
              <p className="inline-block rounded-full bg-lunch px-3 py-1 text-sm font-semibold tracking-wider text-white uppercase">Food scraps</p>
              <p className="tabular mt-2 font-display text-7xl leading-none font-black text-lunch sm:text-8xl">
                <CountUp key={`${district}${month}`} to={Math.round(split.food_share! * 100)} duration={0.6} suffix="%" trigger="load" />
              </p>
              <p className="tabular mt-1 text-sm text-ink">
                Range {percent(split.food_share_low!)} to {percent(split.food_share_high!)}
              </p>
              <p className="mt-3 inline-block rounded-full bg-leaf px-3 py-1 text-sm font-semibold tracking-wider text-ink uppercase">
                Yard waste <span className="tracking-normal">{percent(1 - split.food_share!)}</span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                About {Math.round(split.food_tons!).toLocaleString("en-US")} tons of food and {Math.round(split.yard_tons!).toLocaleString("en-US")} tons of
                leaves and yard trimmings.
              </p>
            </>
          ) : split ? (
            <>
              <p className="font-display text-4xl leading-none font-extrabold text-ink uppercase">No split given</p>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{REASONS[split.declined!] ?? split.declined}</p>
            </>
          ) : (
            <>
              <p className="font-display text-4xl leading-none font-extrabold text-ink uppercase">No service</p>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">The city did not collect curbside compost in this district this month.</p>
            </>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}
