"""Check the Bank of Ghana rate and preserve separately dated MPC decisions."""
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import Request, urlopen

from update_fx import Tables

HOME = "https://www.bog.gov.gh/"
TRENDS = HOME + "monetary-policy/policy-rate-trends/"
FILE = Path(__file__).resolve().parents[1] / "src/lib/policy.json"
HEADER = ["Meeting No.", "MPC Dates", "Effective Date", "BOG Policy Rate"]
MONTHS = "January February March April May June July August September October November December".split()


class RateLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.text = None

    def handle_starttag(self, tag, attrs):
        if tag == "a" and dict(attrs).get("href") == TRENDS:
            self.text = ""

    def handle_data(self, data):
        if self.text is not None:
            self.text += data

    def handle_endtag(self, tag):
        if tag == "a" and self.text is not None:
            self.links.append(" ".join(self.text.split()))
            self.text = None


def rate(raw):
    if not re.fullmatch(r"[0-9]{1,2}(?:[.][0-9]{1,2})?", raw) or float(raw) <= 0:
        raise ValueError("Invalid policy rate")
    return float(raw)


def current_rate(html):
    parser = RateLinks()
    parser.feed(html)
    parser.close()
    values = [a for a, b in zip(parser.links, parser.links[1:])
              if b == "Current Monetary Policy Rate (%)"]
    if len(values) != 1:
        raise ValueError("Missing or ambiguous current rate")
    return rate(values[0])


def decision_date(raw):
    # End of the meeting, not the publication date or the effective date.
    match = re.fullmatch(r"([A-Za-z]+) (\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?, (\d{4})", raw)
    if not match:
        raise ValueError("Unrecognised MPC dates")
    month, first, last, year = match.groups()
    start = date(int(year), MONTHS.index(month) + 1, int(first))
    end = start.replace(day=int(last or first))
    if end < start:
        raise ValueError("Invalid meeting range")
    return end


def verify(old, home, trends, now):
    current = current_rate(home)
    if abs(current - old["current"]) > 5:
        raise ValueError("Policy rate moved over five percentage points, review required")
    parser = Tables()
    parser.feed(trends)
    parser.close()
    tables = [t for t in parser.tables if HEADER in t]
    if len(tables) != 1:
        raise ValueError("Expected one policy history table")
    history = old["history"].copy()
    known = {row["meeting"]: row for row in history}
    records = {}
    for row in tables[0]:
        if row == HEADER:
            continue
        if len(row) != 4 or not row[0].isdigit():
            raise ValueError("Invalid MPC table row")
        number = int(row[0])
        if number < min(known):
            continue
        day = decision_date(row[1])
        if day > now.date() or number in records:
            raise ValueError("Future or duplicate MPC meeting")
        records[number] = dict(meeting=number, date=day.isoformat(), rate=rate(row[3]))
    if not records or max(records) < old["tableThrough"]:
        raise ValueError("History table went backwards")
    if sorted(records) != list(range(min(known), max(records) + 1)):
        raise ValueError("Missing MPC meeting")
    for number, row in sorted(records.items()):
        if number in known:
            if row != known[number]:
                raise ValueError(f"Meeting {number} was revised, review required")
            continue
        last = history[-1]
        if number != last["meeting"] + 1 or row["date"] <= last["date"]:
            raise ValueError("Out-of-order MPC decision")
        if abs(row["rate"] - last["rate"]) > 5:
            raise ValueError("Unusually large change at MPC meeting")
        history.append(row)
    if len(history) > len(known) and history[-1]["rate"] != current:
        raise ValueError("Newest meeting and current rate disagree, review required")
    return dict(checked=now.isoformat(timespec="minutes"), current=current,
                tableThrough=max(records), history=history)


def update(path, home, trends, now):
    data = verify(json.loads(path.read_text(encoding="utf-8")), home, trends, now)
    with NamedTemporaryFile(mode="w", dir=path.parent, encoding="utf-8",
                            newline="\n", delete=False) as tmp:
        json.dump(data, tmp, indent=2)
        tmp.write("\n")
    Path(tmp.name).replace(path)
    print("BoG rate", data["current"], "table through", data["tableThrough"],
          "last dated meeting", data["history"][-1]["meeting"])
    if data["current"] != data["history"][-1]["rate"]:
        print("::warning::Current rate differs from the last dated decision. No date inferred.")


def fetch(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "DataLensGhana/1.0"}),
                         timeout=35) as response:
                if response.status != 200 or response.geturl() != url:
                    raise ValueError("Unexpected Bank of Ghana response")
                body = response.read(2_000_001)
                if len(body) > 2_000_000:
                    raise ValueError("Page size exceeded")
                return body.decode("utf-8")
        except OSError:
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=2) as pool:
        home, trends = pool.map(fetch, [HOME, TRENDS])
    update(FILE, home, trends, datetime.now(timezone.utc))
