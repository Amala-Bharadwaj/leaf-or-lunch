import pandas as pd

BOROUGHS = {"Bronx": "BX", "Brooklyn": "BK", "Manhattan": "MN", "Queens": "QN", "Staten Island": "SI"}


def load_tonnage(path="data/raw/tonnage.csv"):
    t = pd.read_csv(path, dtype={"COMMUNITYDISTRICT": str})
    t.columns = t.columns.str.lower()
    t["date"] = pd.to_datetime(t["month"].str.replace(" / ", "-"))
    t["district"] = t["borough"].map(BOROUGHS) + t["communitydistrict"]
    return t


def organics_matrix(t, start, end):
    """District by month table of residential organics tons, NaN where there was no service."""
    x = t[t["date"].between(start, end)].pivot_table(
        index="district", columns="date", values="resorganicstons"
    )
    return x.where(x > 0)


def leaf_history(t, end="2023-12-01"):
    """Mean yearly tons from the separate leaf collection, over the years a district had it."""
    lv = t[t["leavesorganictons"] > 0]
    lv = lv[lv["date"] <= end]
    return lv.groupby(["district", lv["date"].dt.year])["leavesorganictons"].sum().groupby("district").mean()
