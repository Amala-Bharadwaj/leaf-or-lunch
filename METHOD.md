# Leaf or Lunch: method plan

Status: plan only. No modelling code exists yet. The choice of method, validation and decline rule is open.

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
