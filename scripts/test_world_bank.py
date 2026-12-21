import json
import unittest
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from update_world_bank import CODES, update

NOW = datetime(2027, 4, 1, tzinfo=timezone.utc)
BASE = {"rows": [{"year": y, "policy": 14, **dict.fromkeys(CODES, 5)}
                 for y in range(2010, 2026)],
        "checks": {key: {"checked": "2026-12-20T10:00+00:00", "vintage": "2026-12-16"}
                   for key in CODES}}


def response(code, latest=None):
    records = [{"countryiso3code": "GHA", "indicator": {"id": code}, "obs_status": "",
                "date": str(y), "value": latest if y == 2026 else 5}
               for y in range(2026, 2009, -1)]
    return [{"page": 1, "pages": 1, "total": len(records), "sourceid": "2",
             "lastupdated": "2027-03-30"}, records]


class WorldBank(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "snapshot.json"
        self.path.write_text(json.dumps(BASE))

    def saved(self):
        return json.loads(self.path.read_text())

    def test_partial_year_and_idempotency(self):
        def get(code):
            return response(code, -2.1 if code == CODES["growth"] else None)
        update(self.path, NOW, get)
        update(self.path, NOW, get)
        rows = self.saved()["rows"]
        self.assertEqual(rows[:-1], BASE["rows"])
        self.assertEqual(rows[-1], {"year": 2026, "growth": -2.1})

    def test_isolated_failure(self):
        def get(code):
            if code == CODES["growth"]:
                raise TimeoutError("Unavailable")
            return response(code, 5.1)
        with self.assertRaisesRegex(ValueError, "growth"):
            update(self.path, NOW, get)
        data = self.saved()
        self.assertEqual(data["checks"]["growth"], BASE["checks"]["growth"])
        self.assertNotIn("growth", data["rows"][-1])
        self.assertEqual(data["rows"][-1]["inflation"], 5.1)

    def test_precision(self):
        def get(code):
            payload = response(code)
            payload[1][1]["value"] = 5.0000001
            return payload
        update(self.path, NOW, get)
        self.assertEqual(self.saved()["rows"][-1]["growth"], 5.0000001)

    def test_reject_invalid_rows_and_revisions(self):
        original = self.path.read_bytes()
        for change in [{"countryiso3code": "USA"}, {"indicator": {"id": "other"}},
                       {"value": None}, {"value": 5.1}, {"value": True}, {"value": "5"},
                       {"value": float("nan")}, {"obs_status": "F"}, {"date": "2024"},
                       {"date": "2027"}]:
            def get(code):
                payload = response(code)
                payload[1][1].update(change)
                return payload
            with self.subTest(change=change), self.assertRaises(ValueError):
                update(self.path, NOW, get)
            self.assertEqual(self.path.read_bytes(), original)

    def test_reject_incomplete_or_stale_database(self):
        for change in [{"pages": 2}, {"total": 90}, {"sourceid": "3"},
                       {"lastupdated": "2025-01-01"}, {"lastupdated": "2028-01-01"}]:
            def get(code):
                payload = response(code)
                payload[0].update(change)
                return payload
            with self.subTest(change=change), self.assertRaises(ValueError):
                update(self.path, NOW, get)
            self.assertEqual(self.saved(), BASE)

    def test_large_moves(self):
        with self.assertRaises(ValueError):
            update(self.path, NOW, lambda code: response(code, 95))
        self.assertEqual(self.saved(), BASE)
