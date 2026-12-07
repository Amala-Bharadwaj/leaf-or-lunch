import { useEffect, useState } from "react";
import ElasticSlider from "../components/rb/ElasticSlider";
import Topography from "../components/rb/Topography";
import { type Data, REPO_URL, districtName, loadAll, monthName } from "../data";
import CityMap from "./CityMap";
import History from "./History";
import ResultCard from "./ResultCard";

const START_DISTRICT = "SI03";

function useWide() {
  const query = "(min-width: 900px) and (prefers-reduced-motion: no-preference)";
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-ink-soft">
      <div className="min-w-56 flex-1">
        <div className="h-3 rounded-full" style={{ background: "linear-gradient(90deg,#4caf32,#ecdec4,#c4462c)" }} />
        <div className="mt-1 flex justify-between">
          <span>Mostly yard waste</span>
          <span>Mostly food</span>
        </div>
      </div>
      <span className="flex items-center gap-2">
        <span className="inline-block size-4 rounded-sm" style={{ background: "repeating-linear-gradient(45deg,#5c4636 0 2px,#d9c6a3 2px 5px)" }} />
        No split given
      </span>
      <span className="flex items-center gap-2">
        <span className="inline-block size-4 rounded-sm border border-ink-soft/40 bg-paper-light" style={{ backgroundImage: "radial-gradient(#5c463680 1px, transparent 1.2px)", backgroundSize: "5px 5px" }} />
        No service
      </span>
      <span className="flex items-center gap-2">
        <span className="inline-block size-4 rounded-sm bg-[#cbb995]" />
        Parks and airports
      </span>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState<Data | null>(null);
  const [district, setDistrict] = useState(START_DISTRICT);
  const [monthIndex, setMonthIndex] = useState(0);
  const wide = useWide();

  useEffect(() => {
    loadAll().then((d) => {
      setData(d);
      setMonthIndex(d.months.length - 1);
    });
  }, []);

  const ids = data ? [...new Set(data.splits.map((s) => s.district))].sort() : [];
  const month = data?.months[monthIndex] ?? "";
  const januaries = data ? data.months.flatMap((m, i) => (m.endsWith("-01") ? [i] : [])) : [];

  return (
    <div className="min-h-dvh">
      <header className="relative overflow-hidden bg-bin text-paper-light">
        <div className="absolute inset-0 opacity-40" style={{ background: "repeating-linear-gradient(90deg, rgba(0,0,0,0.35) 0 6px, transparent 6px 26px)" }} />
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-5 pt-6 pb-5">
          <div>
            <h1 className="font-display text-5xl leading-[0.85] font-black tracking-wide uppercase sm:text-6xl">
              <span className="text-leaf-bright">Leaf</span> or <span className="text-lunch-bright">Lunch</span>
            </h1>
            <p className="mt-2 max-w-xl text-paper-light/85">How much of each New York City district's curbside compost is food scraps, and how much is leaves and yard trimmings.</p>
          </div>
          <nav className="flex gap-2 text-sm font-semibold">
            <a className="rounded-full border border-paper-light/30 px-4 py-3 hover:bg-paper-light/10" href="#method">
              Method
            </a>
            <a className="rounded-full border border-paper-light/30 px-4 py-3 hover:bg-paper-light/10" href={`${import.meta.env.BASE_URL}deck.html`}>
              Pitch deck
            </a>
            <a className="rounded-full bg-leaf-bright px-4 py-3 text-ink hover:bg-paper-light" href={REPO_URL}>
              Code
            </a>
          </nav>
        </div>
        <div className="relative flex h-1.5">
          <span className="flex-1 bg-leaf" />
          <span className="flex-1 bg-lunch" />
        </div>
      </header>

      {!data ? (
        <p className="p-8 text-ink-soft">Loading the tonnage records.</p>
      ) : (
        <main className="fibers mx-auto grid max-w-7xl gap-6 px-5 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <section aria-label="Map" className="relative overflow-hidden rounded-2xl border border-ink/15 bg-paper-light/60">
            {wide && (
              <div className="pointer-events-none absolute inset-0">
                <Topography color="#256b1a" lightMode speed={0} intro={false} mouseInteraction={false} clickEffect="none" tilt={0} opacity={0.28} glow={0} fog={0} depthOfField={0} lineCount={26} />
              </div>
            )}
            <div className="relative p-3 sm:p-5">
              <CityMap data={data} month={month} selected={district} onSelect={setDistrict} />
              <div className="mt-2">
                <Legend />
              </div>
            </div>
          </section>

          <section aria-label="District result" className="flex flex-col gap-5">
            <label className="block">
              <span className="text-sm font-semibold tracking-wider text-ink-soft uppercase">District</span>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 block min-h-12 w-full rounded-xl border-2 border-ink/80 bg-paper-light px-3 text-lg font-semibold"
              >
                {ids.map((id) => (
                  <option key={id} value={id}>
                    {districtName(id)}
                  </option>
                ))}
              </select>
            </label>

            <ResultCard district={district} month={month} split={data.byKey.get(`${district}|${month}`)} />

            <div className="rounded-2xl border border-ink/15 bg-paper-light/70 p-5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold tracking-wider text-ink-soft uppercase">Month</span>
                <span className="tabular font-display text-3xl font-extrabold">{monthName(month)}</span>
              </div>
              <ElasticSlider
                value={monthIndex}
                startingValue={0}
                maxValue={data.months.length - 1}
                isStepped
                stepSize={1}
                onChange={(v) => setMonthIndex(Math.round(v))}
                formatValue={(v) => monthName(data.months[Math.round(v)])}
                valuePosition="none"
                leftIcon={<span className="text-xs font-semibold">2022</span>}
                rightIcon={<span className="text-xs font-semibold">2026</span>}
                ticks={januaries}
                trackColor="#d9c6a3"
                rangeColor="#4caf32"
                thumbColor="#2a1d14"
                iconColor="#5c4636"
                thickness={10}
                activeThickness={16}
                ariaLabel="Month"
                className="mt-3 w-full"
              />
              <div className="mt-4">
                <History data={data} district={district} monthIndex={monthIndex} onMonth={setMonthIndex} />
              </div>
            </div>
          </section>

          <section id="method" className="rounded-2xl border border-ink/15 bg-paper-light/70 p-5 text-ink-soft lg:col-span-2">
            <h2 className="font-display text-2xl font-extrabold tracking-wide text-ink uppercase">How the numbers are made</h2>
            <p className="mt-2 max-w-4xl leading-relaxed">
              The city reports one compost number per district and month. The model splits it by assuming food follows the month-to-month pattern of Manhattan
              districts, which have almost no yards, while yard waste follows one seasonal pattern shared across the city. Two citywide figures from the 2023 Waste
              Characterization Study set the overall level. Ranges come from 200 refits on resampled data, and a month gets no split when its range is wider than 40
              percentage points. On a check against leaf tons the city collected separately before 2024, a simpler method that assumes February holds no yard
              waste ranked districts better than this model (0.66 against 0.57). The model was chosen before that check and is reported as it is.
            </p>
            <p className="mt-3">
              <a className="font-semibold text-lunch-deep underline underline-offset-4" href={REPO_URL}>
                Read the full method and code
              </a>
            </p>
          </section>
        </main>
      )}
    </div>
  );
}
