"""Replay a stash ring against two closer equipped-ring OCR headers."""

from pathlib import Path
import sys
from unittest.mock import patch
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
import service


def card(x, y, title, roll, comparison=""):
    rows = [(0, 0, comparison)] if comparison else []
    rows += [
        (0, 32, title),
        (0, 61, "Rare Prismatic Ring"),
        (0, 102, f"+{roll} to maximum Life T1 [1-99]"),
        (0, 155, "Requires Level 64"),
    ]
    return [dict(text=text, x=[x + dx], y=[y + dy]) for dx, dy, text in rows]


class ComparisonTests(unittest.TestCase):
    def scan(self, lines, cursor):
        with (
            patch.object(service.p, "recognize", return_value=lines),
            patch.object(service, "emit") as emit,
        ):
            service.scan(None, None, cursor)
        return emit.call_args

    def test_hovered_ring_wins_on_either_side(self):
        for x in (60, 950):
            lines = (
                card(x, 100, "Stash Band", 73)
                + card(510, 100, "Worn Band", 42, "CURRENTLY EQUIPPED · RING 1")
                + card(510, 400, "Other Band", 55, "CURRENTLY EQUIPPED · RING 2")
            )
            result = self.scan(lines, (512, 460))
            self.assertEqual(result.kwargs["title"], "Stash Band")
            self.assertEqual(result.kwargs["rolls"]["+X to maximum Life"], ["73"])

    def test_primal_belongs_to_the_hovered_card(self):
        for hovered_primal in (True, False):

            def unique(x, comparison, primal):
                lines = card(x, 100, "Dreadcrown", 42, comparison)
                for row in lines:
                    if row["text"] == "Rare Prismatic Ring":
                        row["text"] = "Unique Runed Circlet"
                if primal:
                    lines.append(dict(x=[x], y=[180], text="PRIMAL"))
                return lines

            lines = unique(60, "", hovered_primal) + unique(
                510, "CURRENTLY EQUIPPED", not hovered_primal
            )
            card_data = self.scan(lines, (510, 132)).kwargs
            self.assertEqual(card_data["primal"], hovered_primal)
            self.assertEqual(
                card_data["uid"],
                "dreadcrown_primal" if hovered_primal else "dreadcrown",
            )

    def test_wrapped_unique_title(self):
        lines = [
            dict(x=[541], y=[437], text="Wyrmblade"),
            dict(x=[542], y=[470], text="of the Black Oath"),
            dict(x=[542], y=[502], text="Unique Oathkeeper Blade · Tier 2"),
        ]
        item = self.scan(lines, (915, 573)).kwargs
        self.assertEqual(item["uid"], "wyrmblade_of_the_black_oath")
        self.assertEqual(item["base"], "greatsword_6")

    def test_only_comparison_visible(self):
        result = self.scan(
            card(510, 100, "Worn Band", 42, "CURRENTLY EQUIPPED"), (510, 160)
        )
        self.assertEqual(result.args, ("unreadable",))


if __name__ == "__main__":
    unittest.main()
