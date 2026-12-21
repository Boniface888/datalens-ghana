import json
import unittest
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from update_policy import HEADER, TRENDS, update

NOW = datetime(2027, 1, 30, tzinfo=timezone.utc)
BASE = {"current": 11, "tableThrough": 132, "history": [
    {"meeting": 132, "date": "2026-09-24", "rate": 14},
    {"meeting": 133, "date": "2026-11-18", "rate": 11},
]}
LINK = f'<a href="{TRENDS}">'
HOME = LINK + "11.00</a>" + LINK + "Current Monetary Policy Rate (%)</a>"


def row(number, dates, value):
    return f"<tr><td>{number}</td><td>{dates}</td><td></td><td>{value}</td></tr>"


SEP = row(132, "September 23 – 24, 2026", 14)
NOV = row(133, "November 16 – 18, 2026", 11)
JAN = row(134, "January 25 – 27, 2027", 10.25)


class Policy(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "data.json"
        self.path.write_text(json.dumps(BASE))

    def run_check(self, rows, value="11.00"):
        html = "<table><tr>" + "".join(f"<th>{h}</th>" for h in HEADER) + "</tr>" + rows + "</table>"
        update(self.path, HOME.replace("11.00", value), html, NOW)
        return json.loads(self.path.read_text())

    def test_lag_and_catchup(self):
        for rows in [SEP, SEP + NOV, SEP + NOV]:
            result = self.run_check(rows)
            self.assertEqual(result["history"], BASE["history"])
            self.assertEqual(result["tableThrough"], 132 if rows == SEP else 133)

    def test_current_only(self):
        result = self.run_check(SEP, "10.25")
        self.assertEqual(result["current"], 10.25)
        self.assertEqual(result["history"], BASE["history"])

    def test_new_and_held_decisions(self):
        result = self.run_check(SEP + NOV + JAN, "10.25")
        self.assertEqual(result["history"][-1]["rate"], 10.25)
        self.assertEqual(result["history"][-1]["date"], "2027-01-27")
        self.assertEqual(len(self.run_check(SEP + NOV + JAN, "10.25")["history"]), 3)
        held = self.run_check(SEP + NOV + JAN + row(135, "January 29, 2027", 10.25), "10.25")
        self.assertEqual(len(held["history"]), 4)

    def test_invalid_data_preserves_file(self):
        original = self.path.read_bytes()
        for rows, rate in [(SEP, "NaN"), (SEP, "0"), (SEP, "25"), ("", "11"),
                           (SEP + SEP, "11"), (SEP + JAN, "10.25"),
                           (SEP + NOV.replace(">11<", ">12<"), "11"),
                           (SEP + NOV + JAN, "11"),
                           (SEP + NOV + JAN.replace("January", "March"), "10.25"),
                           (SEP + NOV + JAN.replace("134", "135"), "10.25")]:
            with self.subTest(rows=rows, rate=rate), self.assertRaises(ValueError):
                self.run_check(rows, rate)
            self.assertEqual(self.path.read_bytes(), original)
