import { type Data, monthName, percent } from "../data";

type Props = { data: Data; district: string; monthIndex: number; onMonth: (i: number) => void };

export default function History({ data, district, monthIndex, onMonth }: Props) {
  const rows = data.months.map((m) => data.byKey.get(`${district}|${m}`));
  const max = Math.max(...rows.map((r) => r?.total_tons ?? 0), 1);
  return (
    <div>
      <div className="flex h-28 items-end gap-[2px]" role="group" aria-label="Monthly tons for this district">
        {rows.map((r, i) => {
          const h = r ? (r.total_tons / max) * 100 : 0;
          const label = !r
            ? `${monthName(data.months[i])}: no service`
            : r.declined
              ? `${monthName(data.months[i])}: ${Math.round(r.total_tons)} tons, no split given`
              : `${monthName(data.months[i])}: ${Math.round(r.total_tons)} tons, ${percent(r.food_share!)} food`;
          return (
            <button
              key={data.months[i]}
              type="button"
              tabIndex={-1}
              title={label}
              aria-label={label}
              onClick={() => onMonth(i)}
              className={`relative flex h-full flex-1 flex-col justify-end rounded-t-[3px] ${i === monthIndex ? "outline-2 outline-offset-1 outline-ink" : ""}`}
            >
              {r && r.declined && (
                <span className="block w-full rounded-t-[3px]" style={{ height: `${h}%`, background: "repeating-linear-gradient(45deg,#5c4636 0 2px,#d9c6a3 2px 5px)" }} />
              )}
              {r && !r.declined && (
                <span className="flex w-full flex-col overflow-hidden rounded-t-[3px]" style={{ height: `${h}%` }}>
                  <span className="bg-leaf" style={{ flex: 1 - r.food_share! }} />
                  <span className="bg-lunch" style={{ flex: r.food_share! }} />
                </span>
              )}
              {!r && <span className="block h-[3px] w-full bg-ink-soft/30" />}
            </button>
          );
        })}
      </div>
      <div className="tabular mt-1 flex justify-between text-xs text-ink-soft">
        <span>{monthName(data.months[0], "short")}</span>
        <span>{monthName(data.months[data.months.length - 1], "short")}</span>
      </div>
    </div>
  );
}
