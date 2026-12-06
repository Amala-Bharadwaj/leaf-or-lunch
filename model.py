import numpy as np
import pandas as pd
from scipy.optimize import minimize

ERA_STARTS = pd.to_datetime(["2024-10-01", "2025-04-01"])
WCS_YARD_SHARE = {
    "fall 2022": (pd.date_range("2022-10-01", "2022-12-01", freq="MS"), 0.883),
    "spring 2023": (pd.date_range("2023-04-01", "2023-06-01", freq="MS"), 0.619),
}


def eras(columns):
    """0 before the October 2024 leaf and Manhattan change, 1 until April 2025 enforcement, 2 after."""
    return np.searchsorted(ERA_STARTS, columns, side="right")


def food_curve(x, template):
    """Shared monthly shape of the template districts, from a two-way fit on log tons, mean 1 within each era."""
    era = eras(x.columns)
    logx = np.log(x.loc[template].to_numpy())
    served = ~np.isnan(logx)
    level = np.zeros((len(template), 3))
    shape = np.zeros(logx.shape[1])
    for _ in range(50):
        shape = np.nanmean(logx - level[:, era], axis=0)
        resid = np.where(served, logx - shape, np.nan)
        level = np.column_stack([np.nanmean(resid[:, era == e], axis=1) for e in (0, 1, 2)])
    f = np.exp(shape)
    for e in (0, 1, 2):
        f[era == e] /= f[era == e].mean()
    return f


def fit_split(x, f, fit_mask, targets=None, weight=10.0, start=None):
    """Fit tons = a[d, era] * f[t] + b[d, era] * g[calendar month of t] with everything nonnegative.

    The yard shares in `targets` (season name to share) enter as a squared penalty on the
    tons-weighted yard share over the season's months.
    """
    targets = targets or {name: share for name, (_, share) in WCS_YARD_SHARE.items()}
    X = np.nan_to_num(x.to_numpy())
    M = (fit_mask.to_numpy() & ~np.isnan(x.to_numpy())).astype(float)
    D = len(X)
    E = np.eye(3)[eras(x.columns)]
    cal = x.columns.month.to_numpy() - 1
    w = 1 / ((M * X).sum(1) / M.sum(1)) ** 2 / M.sum()
    seasons = []
    for name, (months, _) in WCS_YARD_SHARE.items():
        s = x.columns.isin(months)
        seasons.append((s, (M * X)[:, s].sum(), targets[name]))

    def loss(p):
        a, b, g = p[: 3 * D].reshape(D, 3), p[3 * D : 6 * D].reshape(D, 3), p[6 * D :]
        y = g[cal]
        A, B = a @ E.T, b @ E.T
        r = M * (A * f + B * y - X)
        G = 2 * w[:, None] * r
        L = (w[:, None] * r**2).sum()
        ga, gb, gy = (G * f) @ E, (G * y) @ E, (G * B).sum(0)
        for s, total, share in seasons:
            diff = (M * B * y)[:, s].sum() / total - share
            L += weight * diff**2
            c = 2 * weight * diff / total
            gb += c * (M * y)[:, s] @ E[s]
            gy[s] += c * (M * B)[:, s].sum(0)
        return L, np.concatenate([ga.ravel(), gb.ravel(), np.bincount(cal, gy, 12)])

    if start is None:
        level = np.nanmean(x.to_numpy(), axis=1)
        start = np.concatenate([np.repeat(level / 2, 3), np.repeat(level / 2, 3), np.ones(12)])
    res = minimize(loss, start, jac=True, method="L-BFGS-B", bounds=[(0, None)] * len(start),
                   options={"maxiter": 20000, "maxfun": 40000})
    a, b, y = res.x[: 3 * D].reshape(D, 3), res.x[3 * D : 6 * D].reshape(D, 3), res.x[6 * D :][cal]
    food = pd.DataFrame((a @ E.T) * f, index=x.index, columns=x.columns)
    yard = pd.DataFrame((b @ E.T) * y, index=x.index, columns=x.columns)
    return food, yard, res.x


def winter_floor(x, f):
    """Baseline: food scaled from each district's February tons in each era, yard is the remainder."""
    era = eras(x.columns)
    feb = x.columns.month == 2
    X = x.to_numpy()
    food = np.full_like(X, np.nan)
    for e in (0, 1, 2):
        k = np.nanmean(X[:, feb & (era == e)] / f[feb & (era == e)], axis=1)
        food[:, era == e] = k[:, None] * f[era == e]
    food = np.minimum(food, X)
    food = pd.DataFrame(food, index=x.index, columns=x.columns)
    return food, x - food
