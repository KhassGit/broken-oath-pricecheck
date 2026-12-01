"""Run on Windows with Broken Oath installed: python tests/test_ocr_word_boundaries.py."""

import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
import pricecheck
from catalog import render_mod, search_template


class WordBoundaryTests(unittest.TestCase):
    def test_numeric_affixes_in_installed_catalog(self):
        self.assertTrue(pricecheck.LABEL)
        for affix, template in pricecheck.LABEL.items():
            label = search_template(template)
            sample = render_mod(template, 23, 48)
            expected = pricecheck.detected_rolls([sample], [label])
            self.assertIn(label, expected, affix)
            for word in re.finditer(r"[A-Za-z]{2,}", sample):
                for split in range(word.start() + 1, word.end()):
                    damaged = sample[:split] + " " + sample[split:]
                    self.assertEqual(
                        pricecheck.detected_rolls([damaged], [label]),
                        expected,
                        (affix, damaged),
                    )

    def test_multiple_splits_and_required_boundaries(self):
        label = "X% increased Critical Strike Chance"
        tiers = {}
        self.assertEqual(
            pricecheck.detected_rolls(
                ["23% in cre as ed Critical S t ri ke Chance T4"], [label], tiers
            ),
            {label: ["23"]},
        )
        self.assertEqual(tiers[label][0], "T4")
        for text in [
            "23% increased CriticalStrike Chance",
            "2 3% increased Critical Strike Chance",
        ]:
            self.assertNotEqual(
                pricecheck.detected_rolls([text], [label]), {label: ["23"]}
            )
        self.assertIsNone(
            re.fullmatch(pricecheck.split_word_pattern("maximumlife"), "maximum life")
        )


if __name__ == "__main__":
    unittest.main()
