"""Refresh headline CPI and quarterly real GDP growth from Ghana at a Glance."""
import json
import re
import time
from datetime import date, datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import Request, urlopen

URL = "https://www.statsghana.gov.gh/"
FILE = Path(__file__).resolve().parents[1] / "src/lib/macro.json"
MONTHS = "January February March April May June July August September October November December".split()
RATE = r"([+-]?[0-9]{1,3}(?:[.][0-9])?)%"
PERIOD = r"(20[0-9]{2})\s*Q([1-4])\b"


class Visible(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.skip = False

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript"):
            self.skip = True

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript"):
            self.skip = False

    def handle_data(self, data):
        if not self.skip:
            self.parts.extend(data.split())


def read_page(html):
    parser = Visible()
    parser.feed(html)
    parser.close()
    text = " ".join(parser.parts).replace("−", "-")
    if "Ghana at a Glance" not in text:
        raise ValueError("GSS indicator section missing")
    return text.split("Ghana at a Glance", 1)[1]


def one(pattern, text):
    matches = re.findall(pattern, text)
    if len(matches) != 1:
        raise ValueError("Missing or ambiguous indicator")
    return matches[0]


def extract(key, text):
    if key == "cpi":
        value, month, year = one(r"\bCPI Inflation\(YoY\) " + RATE +
                                 r" ([A-Za-z]+) (20[0-9]{2})\b", text)
        return f"{year}-{MONTHS.index(month)+1:02d}", float(value)
    production = one(r"\bGDP Growth by Production Quarterly " + RATE + " " + PERIOD, text)
    expenditure = one(r"\bGrowth by Expenditure Quarterly " + RATE + " " + PERIOD, text)
    if production != expenditure:
        raise ValueError("GDP production and expenditure figures disagree")
    value, year, quarter = production
    return f"{year}-Q{quarter}", float(value)


def start(period):
    year, part = period.split("-")
    month = int(part[1]) * 3 - 2 if part.startswith("Q") else int(part)
    return date(int(year), month, 1)


def validate(key, series, observation, now):
    period, value = observation
    history = series["history"]
    last = max(history)
    first, prior = start(period), start(last)
    interval = 1 if key == "cpi" else 3
    distance = (first.year - prior.year) * 12 + first.month - prior.month
    elapsed = (now.year - first.year) * 12 + now.month - first.month
    if elapsed < interval or elapsed > (2 if key == "cpi" else 6):
        raise ValueError("Period incomplete, future or stale")
    if distance not in (0, interval):
        raise ValueError("Period went backwards or skipped a release")
    if distance == 0 and history[last] != value:
        raise ValueError("Revision requires review")
    if not -100 < value < 200 or abs(value - history[last]) > 10:
        raise ValueError("Implausible value or change over 10 percentage points")
    return {"checked": now.isoformat(timespec="minutes"), "history": {**history, period: value}}


def update(path, html, now):
    text = read_page(html)
    data = json.loads(path.read_text(encoding="utf-8"))
    errors = []
    for key in ("cpi", "gdp"):
        try:
            obs = extract(key, text)
            data[key] = validate(key, data[key], obs, now)
            print("Verified", key, *obs)
        except ValueError as exc:
            errors.append(key + ": " + str(exc))
    if len(errors) < 2:
        with NamedTemporaryFile(mode="w", dir=path.parent, encoding="utf-8",
                                newline="\n", delete=False) as tmp:
            json.dump(data, tmp, indent=2)
            tmp.write("\n")
        Path(tmp.name).replace(path)
    if errors:
        raise ValueError("; ".join(errors))


def fetch():
    for attempt in range(3):
        try:
            with urlopen(Request(URL, headers={"User-Agent": "DataLensGhana/1.0"}),
                         timeout=30) as response:
                if response.geturl() != URL or response.status != 200:
                    raise ValueError("Unexpected GSS response")
                body = response.read(2_000_001)
                if len(body) > 2_000_000:
                    raise ValueError("GSS response exceeds size limit")
                return body.decode("utf-8")
        except OSError:
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))


if __name__ == "__main__":
    update(FILE, fetch(), datetime.now(timezone.utc))
