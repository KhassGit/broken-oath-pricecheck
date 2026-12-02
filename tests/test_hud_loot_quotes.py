import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
from hud_market import hud_market


class LootQuotes(unittest.TestCase):
    def test_sellers_and_price_spread(self):
        def row(seller, price):
            return [
                "amulet",
                "chase",
                "Unique",
                {},
                {"rivenstone": price},
                seller,
                84,
                1,
            ]

        rows = [row("A", 18), row("a", 30), row("B", 90)]

        def quote():
            return hud_market(rows, {})["lootQuotes"]["items"]["chase"]

        self.assertEqual(quote(), dict(low=18, high=90, sellers=2))
        rows.extend([row("C", 19), row("D", 20)])
        self.assertEqual(quote()["rate"], 18)
