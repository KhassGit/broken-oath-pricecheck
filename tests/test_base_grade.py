"""Base grade recognition from captured game item headers."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
from clipboard_item import observed_base_grade


class BaseGradeTest(unittest.TestCase):
    def test_from_captured_clipboard_and_tooltip_headers(self):
        fixtures = Path(__file__).resolve().parents[1] / "scripts" / "fixtures"
        self.assertEqual(
            observed_base_grade(
                (fixtures / "sorrow-bite.txt").read_text(encoding="utf-8")
            ),
            96,
        )
        self.assertEqual(
            observed_base_grade(
                (fixtures / "doom-shroud.txt").read_text(encoding="utf-8")
            ),
            63,
        )
        self.assertEqual(
            observed_base_grade("Base Grade 95 Truesworn, 122% of the base"), 95
        )

    def test_no_guessing_from_other_numbers_or_conflicting_headers(self):
        for text in (
            "Rare Hallowed Helm · Tier 2\n122% of the base",
            "Increased Base Grade: 95\n+95 to maximum Life",
            "Base Grade: 122%",
            "Base Grade: 95\nBase Grade: 94",
        ):
            self.assertIsNone(observed_base_grade(text), text)


if __name__ == "__main__":
    unittest.main()
