import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import CountUp from "../components/rb/CountUp";
import FallingText from "../components/rb/FallingText";
import Noise from "../components/rb/Noise";
import SplitText from "../components/rb/SplitText";
import SpotlightCard from "../components/rb/SpotlightCard";
import Topography from "../components/rb/Topography";
import { REPO_URL } from "../data";

type Validation = {
  held_out_leaf_districts: number;
  spearman_vs_past_leaf_tons: Record<string, number>;
  wcs_season_yard_share: Record<string, { study: number; model_b: number; baseline_a: number }>;
  citywide_food_share_last_12_months: { model_b: number; baseline_a: number };
  district_months: { served: number; answered: number; declined_by_reason: Record<string, number> };
  width_threshold_sweep: { max_width_points: number; answered_share_of_eligible: number; held_out_districts_answered_all_fall: number; spearman_answered: number }[];
  c_check_leaf_switch: { districts: number; median_b_yard_over_previous_leaves: number; spearman_b: number; spearman_a: number };
  bootstrap_replicates: number;
};

const r2 = (x: number) => x.toFixed(2);
const pct1 = (x: number) => `${(x * 100).toFixed(1)}%`;
const pct0 = (x: number) => `${Math.round(x * 100)}%`;

const TOOL_URL = `${import.meta.env.BASE_URL}`;
const SCRAPS =
  "oak leaves banana peel grass clippings coffee grounds maple leaves eggshells pine needles apple cores twigs rice onion skins wilted lettuce acorns bread crusts";
const FOOD_WORDS = ["banana", "peel", "coffee", "grounds", "eggshells", "apple", "cores", "rice", "onion", "skins", "wilted", "lettuce", "bread", "crusts"];

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-sm font-semibold tracking-[0.25em] text-leaf-deep uppercase">{children}</p>;
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="mt-2 font-display text-5xl leading-[0.9] font-black tracking-wide uppercase sm:text-7xl">{children}</h2>;
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <SpotlightCard theme="light" spotlightColor="rgba(76, 175, 50, 0.3)" className={`!rounded-2xl !p-6 ${className}`} style={{ "--spotlight-card-surface": "#f4ead6" } as React.CSSProperties}>
      {children}
    </SpotlightCard>
  );
}

function Slide({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col justify-center px-6 py-16 sm:px-10">{children}</div>;
}

function slides(v: Validation): ReactNode[] {
  const rho = v.spearman_vs_past_leaf_tons;
  const wcs = v.wcs_season_yard_share;
  const dm = v.district_months;
  const reasons = dm.declined_by_reason;
  const c = v.c_check_leaf_switch;
  return [
    <div key="hero" className="relative flex h-full flex-col">
      <div className="relative mx-auto w-full max-w-6xl px-6 pt-14 sm:px-10">
        <Kicker>Arbiter Hacks V1, Rethinking Waste</Kicker>
        <SplitText
          text="Leaf or Lunch"
          tag="h1"
          className="name-split mt-3 font-display text-7xl leading-[0.85] font-black tracking-wide uppercase sm:text-9xl"
          splitType="words, chars"
          delay={45}
          textAlign="left"
        />
        <p className="mt-4 max-w-2xl text-xl text-ink-soft sm:text-2xl">New York weighs every district's compost every month. Nobody knows how much of it is food.</p>
      </div>
      <div className="relative min-h-0 flex-1">
        <FallingText
          text={SCRAPS}
          highlightWords={FOOD_WORDS}
          variant="tiles"
          theme="light"
          trigger="auto"
          accentColor="#d63c22"
          gravity={0.7}
          fontSize="clamp(1rem, 2.2vw, 1.6rem)"
          style={{ "--falling-text-tile": "linear-gradient(180deg,#7cc443,#4caf32)", "--falling-text-tile-ink": "#2a1d14" } as React.CSSProperties}
        />
      </div>
    </div>,

    <Slide key="problem">
      <Kicker>The waste problem</Kicker>
      <Title>One number, two materials</Title>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Card>
          <h3 className="font-display text-2xl font-extrabold uppercase">What is wrong</h3>
          <p className="mt-2 text-lg leading-relaxed">
            The city reports one compost weight per district per month. Since October 2024 that weight includes leaves and yard trimmings, so a leafy
            district can look like a strong food-scrap district while keeping little food out of landfill.
          </p>
        </Card>
        <Card>
          <h3 className="font-display text-2xl font-extrabold uppercase">How success is measured</h3>
          <p className="mt-2 text-lg leading-relaxed">
            The districts rank in the same order as the city's old leaf pickup tonnage, the citywide split agrees with the 2023 Waste Characterization
            Study, and when the range is wider than 40 points the tool says it cannot tell.
          </p>
        </Card>
      </div>
    </Slide>,

    <Slide key="why">
      <Kicker>Why the split matters</Kicker>
      <Title>Leaves joined the bin in October 2024</Title>
      <div className="mt-8 grid gap-5 md:grid-cols-[1.2fr_1fr]">
        <Card>
          <blockquote className="text-xl leading-relaxed italic">
            "while it is reasonable to infer that yard trimmings have contributed significantly to the observed rise in capture rates, the absence of detailed,
            representative data means we cannot quantify that contribution with any confidence."
          </blockquote>
          <p className="mt-3 text-ink-soft">Samantha MacBride, NYC curbside organics capture rate report, July 2025</p>
        </Card>
        <Card>
          <p className="text-lg">November tons divided by February tons, 2025 to 2026</p>
          <div className="mt-4 flex items-end gap-6">
            <div>
              <p className="tabular font-display text-6xl font-black text-lunch">1.2</p>
              <p className="text-ink-soft">Manhattan 5, almost no yards</p>
            </div>
            <div>
              <p className="tabular font-display text-6xl font-black text-leaf-deep">4.6</p>
              <p className="text-ink-soft">Staten Island 3</p>
            </div>
          </div>
          <p className="mt-4 text-ink-soft">The fall surge is leaves. Food scraps barely change with the seasons.</p>
        </Card>
      </div>
    </Slide>,

    <Slide key="data">
      <Kicker>Public data only</Kicker>
      <Title>What the model sees, and what it never sees</Title>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [59, "", "text-lunch", "community districts, DSNY monthly tonnage, October 2022 to October 2026"],
          [dm.served, "", "text-lunch", "district-months with curbside compost service"],
          [wcs["fall 2022"].study * 100, "%", "text-leaf-deep", `yard waste in the compost bin, fall 2022 (spring 2023: ${pct1(wcs["spring 2023"].study)}), 2023 Waste Characterization Study`],
          [v.held_out_leaf_districts, "", "text-lunch", "districts with leaf tons from the old separate leaf pickup, held out from fitting"],
        ].map(([n, suffix, color, label]) => (
          <Card key={String(label)}>
            <p className={`tabular font-display text-6xl font-black ${color}`}>
              <CountUp to={Number(n)} decimals={Number(n) % 1 ? 1 : 0} separator="," suffix={String(suffix)} duration={1.2} />
            </p>
            <p className="mt-2 leading-snug text-ink-soft">{label}</p>
          </Card>
        ))}
      </div>
    </Slide>,

    <Slide key="method">
      <Kicker>The method</Kicker>
      <Title>Food plus yard, fitted across all districts</Title>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <Card>
          <p className="font-display text-5xl font-black text-lunch">1</p>
          <h3 className="mt-1 font-display text-2xl font-extrabold uppercase">Food curve</h3>
          <p className="mt-2 leading-relaxed">Food follows the month-to-month pattern of the 12 Manhattan districts, which have almost no yards.</p>
        </Card>
        <Card>
          <p className="font-display text-5xl font-black text-leaf-deep">2</p>
          <h3 className="mt-1 font-display text-2xl font-extrabold uppercase">Yard season</h3>
          <p className="mt-2 leading-relaxed">
            Yard waste follows one seasonal profile shared by the city. Each district has its own amount of each, which may change in October 2024 and April 2025.
          </p>
        </Card>
        <Card>
          <p className="font-display text-5xl font-black text-ink">3</p>
          <h3 className="mt-1 font-display text-2xl font-extrabold uppercase">Level and range</h3>
          <p className="mt-2 leading-relaxed">
            The study's two seasonal yard shares pull the overall level. {v.bootstrap_replicates} refits on resampled data give each month a range.
          </p>
        </Card>
      </div>
    </Slide>,

    <Slide key="decline">
      <Kicker>Saying no</Kicker>
      <Title>
        <span className="text-lunch">{dm.answered.toLocaleString("en-US")}</span> of {dm.served.toLocaleString("en-US")} answered
      </Title>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Card>
          <h3 className="font-display text-2xl font-extrabold uppercase">Why the rest get no split</h3>
          <ul className="tabular mt-3 space-y-2 text-lg">
            <li>{reasons["range wider than 40 points"]} months: range wider than 40 points</li>
            <li>{reasons["January includes Christmas trees"]} months: January, when Christmas trees are in the bin</li>
            <li>{reasons["first months of service"]} months: a district's first three months of service</li>
            <li>{reasons["failed the yardless check"]} months: Manhattan districts that failed the no-yard check</li>
          </ul>
        </Card>
        <Card>
          <h3 className="font-display text-2xl font-extrabold uppercase">Does the 40 point rule help?</h3>
          <table className="tabular mt-3 w-full text-left">
            <thead className="text-sm text-ink-soft">
              <tr>
                <th className="py-1 font-semibold">Widest range allowed</th>
                <th className="font-semibold">Answered</th>
                <th className="font-semibold">Leaf check</th>
              </tr>
            </thead>
            <tbody className="text-lg">
              {v.width_threshold_sweep
                .filter((s) => [20, 40, 100].includes(s.max_width_points))
                .map((s) => (
                  <tr key={s.max_width_points} className={s.max_width_points === 40 ? "font-bold text-lunch-deep" : ""}>
                    <td className="py-1">{s.max_width_points === 100 ? "No limit" : `${s.max_width_points} points`}</td>
                    <td>{pct0(s.answered_share_of_eligible)}</td>
                    <td>{r2(s.spearman_answered)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="mt-3 text-ink-soft">Months it does answer track the held-out leaf tons more closely.</p>
        </Card>
      </div>
    </Slide>,

    <Slide key="check">
      <Kicker>The held-out check</Kicker>
      <Title>The simpler baseline won</Title>
      <div className="mt-8 grid gap-5 md:grid-cols-[1.3fr_1fr]">
        <Card>
          <p className="leading-relaxed text-ink-soft">
            Rank agreement (Spearman) between each district's fall 2025 yard share and its leaf tons from the old separate pickup, {v.held_out_leaf_districts}{" "}
            districts. The model never saw these tons.
          </p>
          <table className="tabular mt-4 w-full text-left text-lg">
            <tbody>
              <tr>
                <td className="py-1.5">Model, chosen before the test</td>
                <td className="text-right font-display text-3xl font-black">{r2(rho.model_b_fall_yard_share)}</td>
              </tr>
              <tr className="text-lunch-deep">
                <td className="py-1.5">Baseline: February holds no yard waste</td>
                <td className="text-right font-display text-3xl font-black">{r2(rho.baseline_a_fall_yard_share)}</td>
              </tr>
              <tr className="text-ink-soft">
                <td className="py-1.5">November tons divided by February tons</td>
                <td className="text-right font-display text-3xl font-black">{r2(rho.nov_to_feb_ratio)}</td>
              </tr>
            </tbody>
          </table>
        </Card>
        <Card>
          <h3 className="font-display text-2xl font-extrabold uppercase">Citywide yard share</h3>
          <table className="tabular mt-3 w-full text-left">
            <thead className="text-sm text-ink-soft">
              <tr>
                <th className="py-1 font-semibold" />
                <th className="font-semibold">Fall 2022</th>
                <th className="font-semibold">Spring 2023</th>
              </tr>
            </thead>
            <tbody className="text-lg">
              <tr>
                <td className="py-1">Study</td>
                <td>{pct1(wcs["fall 2022"].study)}</td>
                <td>{pct1(wcs["spring 2023"].study)}</td>
              </tr>
              <tr>
                <td className="py-1">Model</td>
                <td>{pct1(wcs["fall 2022"].model_b)}</td>
                <td>{pct1(wcs["spring 2023"].model_b)}</td>
              </tr>
              <tr>
                <td className="py-1">Baseline</td>
                <td>{pct1(wcs["fall 2022"].baseline_a)}</td>
                <td>{pct1(wcs["spring 2023"].baseline_a)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-3 text-ink-soft">The model is pulled toward the study's figures, so its match is by construction. The baseline never sees them.</p>
        </Card>
      </div>
      <p className="mt-6 max-w-4xl text-lg">
        The model stays as reported, without further tuning against this check. After separate leaf pickup ended, its yard estimate tracked each district's old
        leaf tons (rank agreement {r2(c.spearman_b)} in {c.districts} districts, baseline {r2(c.spearman_a)}).
      </p>
    </Slide>,

    <Slide key="limits">
      <Kicker>Limits</Kicker>
      <Title>What this cannot tell you</Title>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <Card>
          <p className="text-lg leading-relaxed">No district-level measurement of food against yard waste exists, so the check uses rankings against an older, separate leaf program.</p>
        </Card>
        <Card>
          <p className="text-lg leading-relaxed">The overall level comes from two citywide study figures drawn mostly from Queens in 2022 and 2023.</p>
        </Card>
        <Card>
          <p className="text-lg leading-relaxed">Yard waste that does not follow the seasons is counted as food, and the ranges do not cover every modelling choice.</p>
        </Card>
      </div>
    </Slide>,

    <Slide key="cta">
      <Kicker>What next</Kicker>
      <Title>Count the food, not the leaves</Title>
      <p className="mt-6 max-w-3xl text-xl leading-relaxed text-ink-soft">
        Over the last 12 months the model puts the citywide food share of curbside compost at <strong className="text-lunch-deep">{pct0(v.citywide_food_share_last_12_months.model_b)}</strong>, and the baseline
        at <strong className="text-lunch-deep">{pct0(v.citywide_food_share_last_12_months.baseline_a)}</strong>. Sorting compost by district in the next characterization study would settle which is right and
        show where food-scrap outreach is needed.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={TOOL_URL} className="rounded-full bg-lunch px-7 py-4 text-lg font-semibold text-white hover:bg-ink">
          Open the tool
        </a>
        <a href={REPO_URL} className="rounded-full border-2 border-ink px-7 py-4 text-lg font-semibold hover:bg-ink hover:text-paper-light">
          Read the code
        </a>
      </div>
    </Slide>,
  ];
}

export default function Deck() {
  const [v, setV] = useState<Validation | null>(null);
  const [i, setI] = useState(0);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/validation.json`)
      .then((r) => r.json())
      .then(setV);
  }, []);
  const all = v ? slides(v) : [];
  const go = useCallback((d: number) => setI((n) => Math.max(0, Math.min(all.length - 1, n + d))), [all.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowRight", "PageDown", " "].includes(e.key)) go(1);
      if (["ArrowLeft", "PageUp"].includes(e.key)) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <div className="fibers relative h-dvh overflow-hidden">
      <div className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${i === 0 ? "opacity-100" : "opacity-35"}`}>
        <Topography color="#256b1a" lightMode speed={0.12} tilt={38} opacity={0.5} lineCount={24} glow={0.2} mouseInteraction={false} clickEffect="none" />
      </div>
      <Noise opacity={0.12} fps={12} blendMode="multiply" fixed />
      <AnimatePresence mode="wait">
        <motion.section
          key={i}
          aria-roledescription="slide"
          aria-label={`Slide ${i + 1} of ${all.length}`}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.35 }}
          className="relative h-full overflow-y-auto"
        >
          {all[i]}
        </motion.section>
      </AnimatePresence>
      <nav className="fixed right-4 bottom-4 z-20 flex items-center gap-2 rounded-full bg-bin px-2 py-2 text-paper-light shadow-lg">
        <button type="button" onClick={() => go(-1)} className="size-11 rounded-full hover:bg-paper-light/15" aria-label="Previous slide">
          ←
        </button>
        <span className="tabular px-1 text-sm">
          {i + 1} / {all.length || 9}
        </span>
        <button type="button" onClick={() => go(1)} className="size-11 rounded-full hover:bg-paper-light/15" aria-label="Next slide">
          →
        </button>
      </nav>
    </div>
  );
}
