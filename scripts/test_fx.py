import json
import unittest
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from update_fx import HEADER, update

NOW = datetime(2026, 12, 21, 18, 35, tzinfo=timezone.utc)
BASE = {"date": "2026-12-18", "rates": {c: [9.9, 10.1, 10] for c in ("USD", "GBP", "EUR")}}


def row(c):
    return f"<tr><td>21 Dec 2026</td><td>{c}</td><td>{c}GHS</td><td>9.99</td><td>10.01</td><td>10.00</td></tr>"


PAGE = ("<table><tr>" + "".join(f"<th>{h}</th>" for h in HEADER) +
        "</tr>" + "".join(row(c) for c in BASE["rates"]) + "</table>")


class Rates(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.file = Path(directory.name) / "fx.json"
        self.file.write_text(json.dumps(BASE))

    def test_new_and_unchanged(self):
        update(self.file, PAGE, NOW)
        update(self.file, PAGE, NOW.replace(hour=19))
        data = json.loads(self.file.read_text())
        self.assertEqual(data["rates"]["USD"], [9.99, 10.01, 10])
        self.assertEqual(data["date"], "2026-12-21")
        self.assertEqual(data["checked"], "2026-12-21T19:35+00:00")

    def test_keep_previous_file(self):
        original = self.file.read_bytes()
        for bad in [
            PAGE.replace(row("EUR"), ""), PAGE.replace(row("USD"), row("USD") * 2),
            PAGE.replace("21 Dec", "20 Dec", 1), PAGE.replace("21 Dec", "22 Dec"),
            PAGE.replace("21 Dec", "17 Dec"), PAGE.replace("21 Dec", "18 Dec"),
            PAGE.replace("10.00", "NaN"), PAGE.replace("9.99", "-2"),
            PAGE.replace("9.99", "10.02"), PAGE.replace("10.00", "10.005"),
            PAGE.replace("9.99", "19.99").replace("10.", "20."),
            PAGE.replace("Buying", "Sales"), PAGE[:-8], "",
        ]:
            with self.subTest(html=bad), self.assertRaises(ValueError):
                update(self.file, bad, NOW)
            self.assertEqual(self.file.read_bytes(), original)
        with self.assertRaises(ValueError):
            update(self.file, PAGE, NOW.replace(day=26))
        self.assertEqual(self.file.read_bytes(), original)
