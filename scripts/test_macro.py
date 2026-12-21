import json
import unittest
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from update_macro import update

NOW = datetime(2027, 1, 15, tzinfo=timezone.utc)
BASE = {"cpi": {"history": {"2026-11": 5.4}}, "gdp": {"history": {"2026-Q3": 6.9}}}
CPI = "<b>CPI</b> Inflation(YoY) 4.3% December 2026"
GDP = ("GDP Growth by Production Quarterly 5.0% 2026 Q4 Annual 7.0% Year 2025 "
       "Growth by Expenditure Quarterly 5.0% 2026 Q4")
PAGE = "Ghana at a Glance " + CPI + " " + GDP


class Macro(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "macro.json"
        self.path.write_text(json.dumps(BASE))

    def saved(self):
        return json.loads(self.path.read_text())

    def test_next_period_and_duplicate_check(self):
        for _ in range(2):
            update(self.path, PAGE + "<script>" + PAGE + "</script>", NOW)
        self.assertEqual(self.saved()["cpi"]["history"], {"2026-11": 5.4, "2026-12": 4.3})
        self.assertEqual(self.saved()["gdp"]["history"], {"2026-Q3": 6.9, "2026-Q4": 5.0})

    def test_bad_gdp_keeps_old_quarter(self):
        with self.assertRaises(ValueError):
            update(self.path, PAGE.replace("5.0%", "6.0%", 1), NOW)
        self.assertEqual(self.saved()["gdp"], BASE["gdp"])
        self.assertIn("2026-12", self.saved()["cpi"]["history"])

    def test_bad_cpi_keeps_old_month(self):
        for bad in [CPI + " " + CPI, CPI.replace("YoY", "MoM"),
                    CPI.replace("December", "November"), CPI.replace("December", "October"),
                    CPI.replace("December 2026", "January 2027"), CPI.replace("4.3", "65.0"),
                    CPI.replace("4.3", "NaN"), ""]:
            with self.subTest(cpi=bad), self.assertRaises(ValueError):
                update(self.path, PAGE.replace(CPI, bad), NOW)
            self.assertEqual(self.saved()["cpi"], BASE["cpi"])
            self.assertIn("2026-Q4", self.saved()["gdp"]["history"])

    def test_no_valid_series(self):
        original = self.path.read_bytes()
        for page in ["", "Ghana at a Glance ", PAGE.replace("December 2026", "January 2027").replace("2026 Q4","2027 Q1")]:
            with self.assertRaises(ValueError):
                update(self.path, page, NOW.replace(month=5))
            self.assertEqual(original, self.path.read_bytes())
