from pathlib import Path
from urllib.request import urlretrieve

SOURCES = {
    "tonnage.csv": "https://data.cityofnewyork.us/api/views/ebb7-mvp5/rows.csv?accessType=DOWNLOAD",
    "wcs_main.csv": "https://data.cityofnewyork.us/api/views/bpea-2i5q/rows.csv?accessType=DOWNLOAD",
}

out = Path("data/raw")
out.mkdir(parents=True, exist_ok=True)
for name, url in SOURCES.items():
    urlretrieve(url, out / name)
    print(name, (out / name).stat().st_size, "bytes")
