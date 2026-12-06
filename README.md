# Leaf or Lunch

New York City publishes how many tons of curbside compost it collects in each of its 59 community districts every month, but that number mixes food scraps with leaves and yard trimmings. Leaf or Lunch estimates, for each district and month, how much of that compost is food and how much is yard waste, gives a range for the estimate, and declines to give a split where the data cannot separate the two.

## The waste problem and how success is measured

Food scraps are the part of household waste that the city's organics program most needs to keep out of landfill, yet the published compost tonnage cannot show whether a district is capturing food or only setting out leaves. A leafy district can post a high compost number while capturing little food, so outreach goes to the wrong places. Success means a district-by-month food share that ranks districts the same way as independent evidence of how much yard waste they produce, that matches the city's 2023 Waste Characterization Study at the citywide level, and that says "cannot tell" instead of guessing when its range is too wide.

## Data

All inputs are public. DSNY Monthly Tonnage (NYC Open Data ebb7-mvp5) gives organics tons by district and month, and until 2023 a separate column for leaves collected on their own. The 2023 Waste Characterization Study (NYC Open Data bpea-2i5q) gives the citywide yard share of the organics bin in fall 2022 (88.3 percent) and spring 2023 (61.9 percent). Run `uv run python fetch_data.py` to download both.

## Method

Each district's monthly compost tons are fitted as a food part plus a yard part. The food part follows the month-to-month curve of the 12 Manhattan districts, which have almost no yards. The yard part follows one shared profile across the calendar year. Each district has its own amount of each part, and those amounts may change in October 2024, when leaves moved into the compost bin and Manhattan joined, and in April 2025, when enforcement began. The study's two seasonal yard shares pull the fit toward their values. Ranges come from 200 refits on resampled data. A district-month is declined when the 90 percent range on its food share is wider than 40 percentage points, when it is a January (Christmas trees are now in the bin), when it falls in a district's first three months of service, or when the district is a Manhattan district that fails the check for having no yard waste. METHOD.md has the full details. Run `uv run python run.py 200` to fit the model and write the results to exports/.

## Results

The model was chosen before it was tested, and it loses to the simpler baseline on the held-out check. Against leaf tons the city collected separately in 50 districts before 2024, which the model never sees, the model's fall 2025 yard share has a Spearman rank correlation of 0.57. The baseline, which assumes February holds no yard waste, reaches 0.66, and the plain ratio of November to February tons reaches 0.74. The model's citywide yard shares are 86.5 percent for fall 2022 and 73.6 percent for spring 2023, close to the study's 88.3 and 61.9 percent because it is fitted toward them. The baseline gives 56.6 and 31.1 percent. Over November 2025 to October 2026 the model puts the citywide food share of compost at 80 percent. It answers 1,480 of 2,119 served district-months and declines the rest. The model is kept as the reported method and was not tuned any further against the held-out check.

## Limits

No district-level measurement of food against yard waste exists, so the held-out check uses rankings against an older, separate leaf program. The food versus yard level comes from two citywide study figures drawn mostly from Queens in 2022 and 2023. Yard waste that does not follow the seasons is counted as food.
