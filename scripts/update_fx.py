"""Validate a complete Bank of Ghana daily table before replacing the snapshot."""
import json
import re
import time
from datetime import date, datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import Request, urlopen

URL = "https://www.bog.gov.gh/treasury-and-the-markets/daily-interbank-fx-rates/"
FILE = Path(__file__).resolve().parents[1] / "src/lib/fx.json"
CODES = ("USD", "GBP", "EUR")
HEADER = ["Date", "Currency", "Currency Pair", "Buying", "Selling", "Mid Rate"]


class Tables(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tables = []
        self.cell = None
        self.table = None

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.table = []
        elif tag == "tr":
            self.row = []
        elif tag in ("td", "th"):
            self.cell = ""

    def handle_data(self, data):
        if self.cell is not None:
            self.cell += data

    def handle_endtag(self, tag):
        if self.table is None:
            return
        if tag in ("td", "th"):
            self.row.append(" ".join(self.cell.split()))
            self.cell = None
        elif tag == "tr":
            self.table.append(self.row)
        elif tag == "table":
            self.tables.append(self.table)
            self.table = None


def parse(html, previous, now):
    parser = Tables()
    parser.feed(html)
    parser.close()
    tables = [t for t in parser.tables if HEADER in t]
    if len(tables) != 1:
        raise ValueError("Expected one complete daily exchange table")
    rates, dates = {}, set()
    for row in tables[0]:
        if len(row) < 3 or row[2] not in [c + "GHS" for c in CODES]:
            continue
        code = row[2][:3]
        if code in rates or len(row) != 6:
            raise ValueError(f"Duplicate or malformed row for {code}")
        dates.add(datetime.strptime(row[0], "%d %b %Y").date())
        if not all(re.fullmatch(r"[0-9]{1,4}(?:[.][0-9]{1,4})?", v) for v in row[3:]):
            raise ValueError(f"Invalid numeric format for {code}")
        buy, sell, mid = map(float, row[3:])
        if not 0 < buy <= mid <= sell or abs((buy + sell) / 2 - mid) > 0.00011:
            raise ValueError(f"Invalid spread or midpoint for {code}")
        for value, old in zip((buy, sell, mid), previous["rates"][code], strict=True):
            if abs(value / old - 1) > 0.15:
                raise ValueError(f"Change over 15% for {code} needs review")
        rates[code] = [buy, sell, mid]
    if set(rates) != set(CODES) or len(dates) != 1:
        raise ValueError("Missing currency or inconsistent trading dates")
    day = dates.pop()
    if not date.fromisoformat(previous["date"]) <= day <= now.date():
        raise ValueError("Trading date went backwards or is in the future")
    if (now.date() - day).days > 4:
        raise ValueError("Source is over four calendar days old")
    if day.isoformat() == previous["date"] and rates != previous["rates"]:
        raise ValueError("Same-day revision requires manual review")
    return dict(date=day.isoformat(), checked=now.isoformat(timespec="minutes"),
                rates={code: rates[code] for code in CODES})


def fetch():
    for attempt in range(3):
        try:
            with urlopen(Request(URL, headers={"User-Agent": "DataLensGhana/1.0"}),
                         timeout=30) as response:
                if response.geturl() != URL or response.status != 200:
                    raise ValueError("Unexpected source or HTTP status")
                return response.read(2_000_000).decode("utf-8")
        except OSError:
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))


def update(path, html, now):
    data = parse(html, json.loads(path.read_text(encoding="utf-8")), now)
    with NamedTemporaryFile(dir=path.parent, mode="w", encoding="utf-8",
                            delete=False, newline="\n") as tmp:
        json.dump(data, tmp, indent=2)
        tmp.write("\n")
    Path(tmp.name).replace(path)
    print("Validated USD, GBP and EUR for", data["date"], "at", data["checked"])


if __name__ == "__main__":
    update(FILE, fetch(), datetime.now(timezone.utc))
