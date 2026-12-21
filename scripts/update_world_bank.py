"""Update Ghana's four WDI series while preserving independent BoG observations."""
import json
import math
import re
import time
from datetime import date, datetime, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import Request, urlopen

FILE = Path(__file__).resolve().parents[1] / "src/lib/economy.json"
BASE = "https://api.worldbank.org/v2/country/GHA/indicator/"
CODES = {"inflation": "FP.CPI.TOTL.ZG", "growth": "NY.GDP.MKTP.KD.ZG",
         "exchange": "PA.NUS.FCRF", "unemployment": "SL.UEM.TOTL.ZS"}


def fetch(code):
    url = BASE + code + "?format=json&per_page=100"
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "DataLensGhana/1.0"}),
                         timeout=30) as response:
                if response.geturl() != url or response.status != 200:
                    raise ValueError("Unexpected API response")
                body = response.read(1_000_001)
                if len(body) > 1_000_000:
                    raise ValueError("Response too large")
                return json.loads(body)
        except OSError:
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))


def validate(key, payload, rows, previous, now):
    meta, observations = payload
    if (not isinstance(observations, list) or meta["sourceid"] != "2" or
            meta["page"] != 1 or meta["pages"] != 1 or meta["total"] != len(observations)):
        raise ValueError("Incomplete response or wrong dataset")
    vintage = date.fromisoformat(meta["lastupdated"])
    if vintage > now.date() or (previous and vintage < date.fromisoformat(previous["vintage"])):
        raise ValueError("Unexpected database update date")
    seen, values = set(), {}
    for item in observations:
        if item["countryiso3code"] != "GHA" or item["indicator"]["id"] != CODES[key]:
            raise ValueError("Wrong country or indicator")
        if not re.fullmatch("[0-9]{4}", item["date"]) or item["date"] in seen:
            raise ValueError("Invalid or duplicate year")
        seen.add(item["date"])
        year, value = int(item["date"]), item["value"]
        if year < 2010 or value is None:
            continue
        if year >= now.year or item["obs_status"] not in ("", "A"):
            raise ValueError(f"Unfinished year or flagged observation in {year}")
        if type(value) not in (float, int) or not math.isfinite(value):
            raise ValueError(f"Invalid number in {year}")
        if ((key == "exchange" and not 0 < value < 10000) or
                (key == "unemployment" and not 0 <= value <= 100) or
                (key in ("inflation", "growth") and not -100 < value < 300)):
            raise ValueError(f"Out of range in {year}")
        values[year] = value
    if not values or sorted(values) != list(range(2010, max(values) + 1)):
        raise ValueError("Missing annual observations")
    for year, row in rows.items():
        if key not in row:
            continue
        if year not in values:
            raise ValueError(f"Lost previously published year {year}")
        old, new = row[key], values[year]
        if abs(old - new) > 0.000001 or round(old, 2) != round(new, 2):
            raise ValueError(f"Review revision for {year}: {old} -> {new}")
    for year, value in values.items():
        if key in rows.get(year, {}):
            continue
        prior = values[year - 1]
        if (abs(value / prior - 1) > 0.75 if key == "exchange" else abs(value - prior) > 30):
            raise ValueError(f"Review large annual movement in {year}")
    return values, vintage.isoformat()


def update(path, now, get=fetch):
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, list):
        data = {"checks": {}, "rows": data}
    rows = {r["year"]: r for r in data["rows"]}
    if len(rows) != len(data["rows"]) or min(rows) != 2010:
        raise ValueError("Invalid local history")
    errors = []
    for key, code in CODES.items():
        try:
            values, vintage = validate(key, get(code), rows, data["checks"].get(key), now)
        except (ValueError, OSError, TypeError, KeyError, IndexError, OverflowError) as exc:
            errors.append(f"{key}: {exc}")
            continue
        for year, value in values.items():
            rows.setdefault(year, {"year": year})[key] = value
        data["checks"][key] = {"checked": now.isoformat(timespec="minutes"), "vintage": vintage}
        print(code, "verified through", max(values), "WDI database date", vintage)
    if len(errors) < len(CODES):
        data["rows"] = [rows[y] for y in sorted(rows)]
        with NamedTemporaryFile(mode="w", dir=path.parent, encoding="utf-8",
                                newline="\n", delete=False) as tmp:
            json.dump(data, tmp, indent=2, allow_nan=False)
            tmp.write("\n")
        Path(tmp.name).replace(path)
    if errors:
        raise ValueError("; ".join(errors))


if __name__ == "__main__":
    update(FILE, datetime.now(timezone.utc))
