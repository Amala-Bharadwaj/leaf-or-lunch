import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import spearmanr

from load import leaf_history, load_tonnage, organics_matrix
from model import WCS_YARD_SHARE, fit_split, food_curve, winter_floor

START, END = "2022-01-01", "2026-10-01"
WINDOW = "2022-10-01"
MAX_WIDTH = 0.40
RAMP = 3
TARGET_SD = 0.05
YARDLESS_MAX = 0.10
N_BOOT = int(sys.argv[1]) if len(sys.argv) > 1 else 200
FALL = pd.date_range("2025-10-01", "2025-12-01", freq="MS")
LAST_YEAR = pd.date_range("2025-11-01", "2026-10-01", freq="MS")

rng = np.random.default_rng(0)
t = load_tonnage()
full = organics_matrix(t, START, END)
first = full.notna().to_numpy().argmax(axis=1)
started_late = full.notna().to_numpy()[:, 0] == 0
month_index = np.arange(full.shape[1])[None, :] - first[:, None]
ramp = pd.DataFrame(started_late[:, None] & (month_index >= 0) & (month_index < RAMP), full.index, full.columns)
first_month = pd.DataFrame(started_late[:, None] & (month_index == 0), full.index, full.columns)

x = full.loc[:, WINDOW:]
ramp, fit_mask = ramp.loc[:, WINDOW:], ~first_month.loc[:, WINDOW:]
fit_mask.loc[:, x.columns.month == 1] = False
template = [d for d in x.index if d.startswith("MN")]
f = food_curve(x, template)
food, yard, params = fit_split(x, f, fit_mask)
share = food / (food + yard)
a_food, a_yard = winter_floor(x, f)


def yard_share(fd, yd, rows, months):
    yd = yd.loc[rows, months].where(x.loc[rows, months].notna())
    fd = fd.loc[rows, months].where(x.loc[rows, months].notna())
    return float(yd.sum().sum() / (yd.sum().sum() + fd.sum().sum()))


boot = []
pred = (food + yard).to_numpy()
ratio = (x.to_numpy() / pred)
for _ in range(N_BOOT):
    xb = pred.copy()
    for i in range(len(x)):
        r = ratio[i][~np.isnan(ratio[i]) & fit_mask.to_numpy()[i]]
        xb[i] *= rng.choice(r, size=pred.shape[1]) if len(r) else 1
    xb = pd.DataFrame(np.where(x.notna(), xb, np.nan), x.index, x.columns)
    tb = list(rng.choice(template, size=len(template)))
    targets = {k: float(np.clip(s + rng.normal(0, TARGET_SD), 0, 1)) for k, (_, s) in WCS_YARD_SHARE.items()}
    fb, yb, _ = fit_split(xb, food_curve(xb, tb), fit_mask, targets, start=params)
    boot.append((fb / (fb + yb)).to_numpy())
boot = np.array(boot)
low = pd.DataFrame(np.nanpercentile(boot, 5, axis=0), x.index, x.columns)
high = pd.DataFrame(np.nanpercentile(boot, 95, axis=0), x.index, x.columns)
width = high - low

loo = {}
for d in template:
    fl, yl, _ = fit_split(x, food_curve(x, [m for m in template if m != d]), fit_mask)
    loo[d] = {"model_b": yard_share(fl, yl, [d], LAST_YEAR), "baseline_a": yard_share(a_food, a_yard, [d], LAST_YEAR)}
failed = [d for d, v in loo.items() if v["model_b"] > YARDLESS_MAX]


def reasons(max_width):
    r = pd.DataFrame(None, x.index, x.columns, dtype=object)
    r[width > max_width] = "range wider than %d points" % round(max_width * 100)
    r.loc[failed] = "failed the yardless check"
    r.loc[:, x.columns.month == 1] = "January includes Christmas trees"
    r[ramp] = "first months of service"
    r[x.isna()] = "no service"
    return r


declined = reasons(MAX_WIDTH)

leaves = leaf_history(t)
held = leaves.index
fall_x = x.loc[held, FALL]
candidates = {
    "model_b_fall_yard_tons": yard.loc[held, FALL].sum(axis=1),
    "baseline_a_fall_yard_tons": a_yard.loc[held, FALL].sum(axis=1),
    "nov_to_feb_ratio": x.loc[held, "2025-11-01"] / x.loc[held, "2026-02-01"],
    "fall_total_tons": fall_x.sum(axis=1),
    "model_b_fall_yard_share": yard.loc[held, FALL].sum(axis=1) / (food + yard).loc[held, FALL].sum(axis=1),
    "baseline_a_fall_yard_share": a_yard.loc[held, FALL].sum(axis=1) / fall_x.sum(axis=1),
}
rho = {k: float(spearmanr(v, leaves[held]).statistic) for k, v in candidates.items()}
boot_rho = []
for bshare in boot:
    bs = pd.DataFrame(bshare, x.index, x.columns)
    boot_rho.append(spearmanr(((1 - bs) * x).loc[held, FALL].sum(axis=1), leaves[held]).statistic)
rho_interval = [float(np.percentile(boot_rho, 5)), float(np.percentile(boot_rho, 95))]

sweep = []
eligible = reasons(10.0).isna()
for mw in (0.2, 0.3, 0.4, 0.5, 0.6, 1.0):
    answered = reasons(mw).isna()
    ok = [d for d in held if answered.loc[d, FALL].all()]
    sweep.append({
        "max_width_points": round(mw * 100),
        "answered_share_of_eligible": float(answered.sum().sum() / eligible.sum().sum()),
        "held_out_districts_answered_all_fall": len(ok),
        "spearman_answered": float(spearmanr(yard.loc[ok, FALL].sum(axis=1), leaves[ok]).statistic) if len(ok) > 2 else None,
    })

switch = [("QN", "2021", "2022"), ("BX", "2023", "2024"), ("SI", "2023", "2024")]
c_rows = []
for borough, before, after in switch:
    nd = pd.to_datetime([f"{after}-11-01", f"{after}-12-01"])
    prev = t[(t["district"].str.startswith(borough)) & t["date"].isin(pd.to_datetime([f"{before}-11-01", f"{before}-12-01"]))]
    prev = prev.groupby("district")["leavesorganictons"].sum()
    for d, tons in prev[prev > 0].items():
        c_rows.append({"district": d, "fall": after, "previous_separate_leaf_tons": float(tons),
                       "bin_tons": float(x.loc[d, nd].sum()),
                       "model_b_yard_tons": float(yard.loc[d, nd].sum()),
                       "baseline_a_yard_tons": float(a_yard.loc[d, nd].sum())})
c = pd.DataFrame(c_rows)
c_check = {
    "districts": len(c),
    "median_b_yard_over_previous_leaves": float((c["model_b_yard_tons"] / c["previous_separate_leaf_tons"]).median()),
    "median_a_yard_over_previous_leaves": float((c["baseline_a_yard_tons"] / c["previous_separate_leaf_tons"]).median()),
    "spearman_b": float(spearmanr(c["model_b_yard_tons"], c["previous_separate_leaf_tons"]).statistic),
    "spearman_a": float(spearmanr(c["baseline_a_yard_tons"], c["previous_separate_leaf_tons"]).statistic),
    "rows": c_rows,
}

wcs = {}
for name, (months, target) in WCS_YARD_SHARE.items():
    rows = x.index[x[months].notna().any(axis=1)]
    wcs[name] = {"study": target, "model_b": yard_share(food, yard, rows, months),
                 "baseline_a": yard_share(a_food, a_yard, rows, months)}

served = x.notna()
validation = {
    "held_out_leaf_districts": len(held),
    "spearman_vs_past_leaf_tons": rho,
    "model_b_fall_yard_tons_spearman_90pct": rho_interval,
    "yardless_leave_one_out": loo,
    "yardless_failed": failed,
    "c_check_leaf_switch": c_check,
    "wcs_season_yard_share": wcs,
    "citywide_food_share_last_12_months": {
        "model_b": 1 - yard_share(food, yard, x.index, LAST_YEAR),
        "baseline_a": 1 - yard_share(a_food, a_yard, x.index, LAST_YEAR),
    },
    "district_months": {
        "served": int(served.sum().sum()),
        "answered": int((declined.isna()).sum().sum()),
        "declined_by_reason": declined[served].stack().value_counts().to_dict(),
    },
    "width_threshold_sweep": sweep,
    "bootstrap_replicates": N_BOOT,
}

splits = []
for d in x.index:
    for m in x.columns[served.loc[d]]:
        total = float(x.loc[d, m])
        row = {"district": d, "month": m.strftime("%Y-%m"), "total_tons": round(total, 1),
               "declined": declined.loc[d, m]}
        if row["declined"] is None or pd.isna(row["declined"]):
            s = float(share.loc[d, m])
            row.update(declined=None, food_tons=round(total * s, 1), yard_tons=round(total * (1 - s), 1),
                       food_share=round(s, 3), food_share_low=round(float(low.loc[d, m]), 3),
                       food_share_high=round(float(high.loc[d, m]), 3))
        splits.append(row)

districts = []
for d in x.index:
    ok = declined.loc[d, LAST_YEAR].isna()
    tons = x.loc[d, LAST_YEAR][ok]
    s = share.loc[d, LAST_YEAR][ok]
    districts.append({
        "district": d,
        "past_leaf_tons_per_year": None if d not in leaves else round(float(leaves[d]), 1),
        "last_12_months_tons": round(float(x.loc[d, LAST_YEAR].sum()), 1),
        "months_answered": int(ok.sum()),
        "food_share_answered_months": None if ok.sum() == 0 else round(float((tons * s).sum() / tons.sum()), 3),
    })

out = Path("exports")
out.mkdir(exist_ok=True)
for name, data in [("splits", splits), ("districts", districts), ("validation", validation)]:
    (out / f"{name}.json").write_text(json.dumps(data, indent=1))
print(json.dumps({k: v for k, v in validation.items() if k != "c_check_leaf_switch"}, indent=1))
print(json.dumps({k: v for k, v in c_check.items() if k != "rows"}, indent=1))
