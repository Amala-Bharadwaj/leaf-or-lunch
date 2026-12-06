# Leaf or Lunch: method plan

Status: method B is built and validated (Dec 5, 2026). Results and open questions are at the end.

## The quantity

For each of the 59 community districts and each month, split DSNY's residential organics tons (column RESORGANICSTONS in DSNY Monthly Tonnage, Open Data ebb7-mvp5) into food scraps and yard trimmings, each with a range, or decline.

## What the data allows (explored Dec 5, 2026)

- Tonnage runs from Jan 1990 to Oct 2026. The organics column has all 59 districts every month only from Jan 2025 (2024 has 492 of 708 district-months). Most districts started in pilots between 2013 and 2020, service largely stopped from mid 2020 through 2021, and the last 13 districts first appear in Oct 2022 (5), Oct 2023 (4) and Oct 2024 (4). Citywide organics jumped from about 3,100 tons in Mar 2025 to 9,100 in Apr 2025.
- The separate leaves column has 344 district-months from 2016 to 2023 in 50 districts, 299 of them in November and December. It has been empty since Oct 2024, when leaves moved into the organics bin. The Christmas tree column stopped in 2024, so January organics now include trees.
- The 2023 Waste Characterization Study (WCS, Open Data bpea-2i5q) gives organics-bin composition citywide only, but split by season: yard waste is 88.3 percent in Season 1 (fall 2022) and 61.9 percent in Season 2 (spring 2023), 77.2 percent for the year. It also gives yard and food shares in the trash for nine income and density strata (yard ranges from 1.9 percent of trash in HDMI to 14.2 percent in LDHI).
- First signal: the ratio of November 2025 to February 2026 organics runs from 1.2 in Manhattan districts with no yards to 4.6 in Staten Island 3. Across the 50 districts with leaf history, its Spearman correlation with historical leaf tons is 0.76. Any model has to beat this raw ratio.

## Three options

A. Winter floor decomposition. Food is assumed to follow the small seasonal shape seen in yardless districts (Manhattan districts with no leaf history), scaled to each district's February level and trend. Yard is whatever remains, floored at zero. Ranges come from resampling the template districts and residual months. Tradeoff: simple and easy to explain, but any yard waste set out in February is counted as food, and step changes such as the April 2025 enforcement shift both components at once.

B. Two-component nonnegative factorization across all districts. The district by month matrix is fitted as food loading times a shared food curve plus yard loading times a shared yard curve, with the food curve anchored to yardless districts and the WCS seasonal shares as a soft constraint. Ranges come from a bootstrap over months and districts. Tradeoff: uses all 59 districts together, gives the clearest ML story for Best ML Usage and has A as a built-in baseline, but it assumes every district shares the same two seasonal shapes and is harder to explain in a two minute video.

C. Natural experiments. Use the end of separate leaf collection in Oct 2024: in districts with leaf history, the jump in November organics against earlier Novembers estimates yard tons directly, and can be compared with each district's past leaf tons. Tradeoff: the most credible number, but it covers about 50 districts and only the fall months, and it is confounded with Manhattan's Oct 2024 start and general program growth. It works better as a check than as the estimator.

Recommendation: B, with A as the baseline it must beat and C plus the leaf history as held-out validation.

## Ground truth for validation

No district-month food versus yard figure exists anywhere. What can be checked:

1. Historical leaf tons, Nov and Dec 2016 to 2023, 50 districts. Never used in fitting. Test: rank correlation of each district's estimated fall yard tons with its past leaf tons, against the 0.76 raw-ratio baseline.
2. WCS seasonal shares, 88.3 and 61.9 percent yard. Test: the model's yard share for the districts and months the sorts covered. Only two numbers, and the sampling districts and dates still need confirming from the WCS report.
3. Yardless districts. Test: leave-one-out, each Manhattan district's yard estimate should be near zero when it is left out of the food template.
4. WCS trash composition by stratum. Test: districts in low-density high-income strata should get larger yard shares. This needs the published district to stratum mapping, not yet found.
5. Outside figures for a sanity check only: the 2019 IBO estimate that yard was about 35 percent of Staten Island organics, and MacBride's citywide capture rates.

## When to decline

A district-month gets no split when any of these hold, with the threshold hers to set:
- the 90 percent range on food share is wider than a set width (for example 40 points);
- the district had no service yet, or started within the last three months;
- the month is January (Christmas trees) or within two months of a known policy step not in the model;
- the district fails its leave-one-out check.

## Decisions (hers, Dec 5, 2026)

- Method B, with A as the baseline and C as a check.
- Decline when the 90 percent range on food share is wider than 40 percentage points, checked against the held-out leaf tons before locking it.

## As built

Code: load.py (data), model.py (food curve, B fit, A baseline), run.py (bootstrap, validation, exports). Run with `uv run python run.py 200`.

- Window Oct 2022 to Oct 2026, 2,119 served district-months.
- Food curve: a two-way fit on log tons of the 12 Manhattan districts (chosen as the yardless set by borough, not by leaf history, so the leaf data stays held out).
- B: tons = a[district, era] times food curve plus b[district, era] times yard profile, all nonnegative. Three eras: before Oct 2024 (leaf collection moved into the bin, Manhattan started), Oct 2024 to Mar 2025, and from Apr 2025 (enforcement). WCS shares enter as a squared penalty with weight 10 on the tons-weighted yard share of Oct to Dec 2022 and Apr to Jun 2023.
- Ranges: 200 bootstrap fits, each resampling the template districts, resampling each district's residual ratios across months, and moving the WCS targets by a normal draw with a 5 point standard deviation.
- Fitting skips January and each new district's first month. Held-out leaf measure: mean yearly separate leaf tons over the years each district had it (1993 to 2023, 50 districts).

Implementation choices made by me, not her, that she should know:
- The yard profile is one value per calendar month, repeated every year. With a free value per month, the food versus yard level can be shifted independently inside each era without changing the fit, so only the era with the WCS sorts was pinned and the other two landed wherever the optimizer started. An earlier free-month version scored better on the leaf check (0.89) but that number came from an unidentified fit, so it is not reported as a result.
- Era boundaries, penalty weight 10, the 5 point target noise, the 10 percent yardless pass mark and the Oct to Dec and Apr to Jun season months are my defaults.

## Results

Held-out leaf tons, Spearman over 50 districts, fall 2025:

| Signal | Yard tons | Yard share |
|---|---|---|
| B | 0.76 (90 percent bootstrap 0.65 to 0.80) | 0.57 |
| A, winter floor | 0.87 | 0.66 |
| Nov to Feb ratio | not a tonnage | 0.74 |
| Total fall organics tons, no split | 0.84 | not a share |

B does not beat A or the raw ratio. Total tons alone reach 0.84, so tonnage correlations mostly measure district size, and the share column is the fairer test.

WCS seasons, yard share: study 88.3 and 61.9 percent; B 86.5 and 73.6 (B was fitted toward these); A 56.6 and 31.1 (A never sees them). Citywide food share, Nov 2025 to Oct 2026: B 80 percent, A 75 percent.

C check (23 districts in the fall after their separate leaf pickup ended, Queens 2022, Bronx and Staten Island 2024): yard tons in the bin were about 4 times the previous fall's separate leaf tons for both B (median 3.95) and A (3.85). Spearman with the previous leaf tons: B 0.72, A 0.80.

Yardless leave-one-out: MN03 (19 percent yard), MN08 (10.1) and MN11 (25) fail the 10 percent mark under B and are declined. Under A all 12 pass except MN02 at 10.2.

Answered versus declined, at the 40 point rule: 1,480 of 2,119 served district-months answered. Declined: 263 for range width, 160 January, 156 first three months of service, 60 failed yardless check.

Threshold check against held-out leaf tons:

| Max width (points) | Share of eligible answered | Held-out districts with all fall answered | Spearman, those districts |
|---|---|---|---|
| 20 | 55 percent | 10 | 0.88 |
| 30 | 74 percent | 26 | 0.88 |
| 40 | 85 percent | 39 | 0.86 |
| 50 | 94 percent | 45 | 0.80 |
| 100 | 100 percent | 48 | 0.78 |

The 40 point rule does separate better estimates from worse ones (0.86 answered against 0.78 for all). The threshold has not been changed.

## Open for her

- B loses to A on the held-out check. Options: keep B and report that honestly, make A the main estimator with B as a comparison, or change B (for example yard loading per district that varies by season). Any change made after seeing the held-out result costs that check its independence.
- A and B disagree on what February holds, which is where they disagree most. A assumes February has no yard. B, pulled by the WCS shares, puts yard in every month.
- Whether to keep the 40 point threshold.
