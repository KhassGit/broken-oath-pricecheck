import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))

from game_market_form import fill_reviewed_form, market_fields


def row(text, x, y):
    return {"text": text, "x": x, "y": y}


# Anchors observed on the current Patch 102 Buy panel at the reference scale.
BUY = [
    row("SETTLER WAGON", [16, 119], [56, 56]),
    row("MARKET", 297, 98),
    row("BUY", 65, 165),
    row("SELL", 157, 165),
    row("Name or base", [52, 98, 117], [229, 232, 227]),
    row("Any rarity", [51, 84], [268, 267]),
    row("Level of all Skill Gems", 51, 384),
    row("Max level", 52, 422),
    row("Min gold", 175, 421),
    row("Clear", 434, 422),
    row("Search", 501, 422),
    row("Save search", [50, 87], [461, 459]),
]


class NativeMarketTests(unittest.TestCase):
    def test_only_anchored_buy_controls_and_scale(self):
        for factor in (0.75, 1, 1.5):

            def scale(value, factor=factor):
                return (
                    [int(x * factor) for x in value]
                    if isinstance(value, list)
                    else int(value * factor)
                )

            lines = [row(r["text"], scale(r["x"]), scale(r["y"])) for r in BUY]
            self.assertEqual(set(market_fields(lines)), {"name", "mods", "search"})
        for anchor in (
            "BUY",
            "MARKET",
            "Any rarity",
            "Max level",
            "Min gold",
            "Save search",
        ):
            self.assertFalse(market_fields([r for r in BUY if r["text"] != anchor]))

    def test_observed_search_misread_is_bound_to_clear_and_the_buy_row(self):
        lines = [row("Seorch", 501, 422) if r["text"] == "Search" else r for r in BUY]
        self.assertIn("search", market_fields(lines))
        moved = [row("Seorch", 501, 388) if r["text"] == "Seorch" else r for r in lines]
        self.assertNotIn("search", market_fields(moved))
        self.assertNotIn(
            "search", market_fields([r for r in lines if r["text"] != "Clear"])
        )

    def test_covered_search_stays_manual(self):
        covered = [r for r in BUY if r["text"] not in {"Clear", "Search"}]
        self.assertEqual(set(market_fields(covered)), {"name", "mods"})

    def test_wrong_form_or_unreadable_field_receives_no_input(self):
        for fields in ({}, {"name": ("Name or base", 52, 229)}):

            def act(_):
                self.fail("unverified form must not receive input")

            self.assertEqual(
                fill_reviewed_form(
                    [("mods", "Life 60+")], lambda fields=fields: fields, act, act
                ),
                (False, False),
            )

    def test_fills_and_submits_only_if_same_control_confirms_text(self):
        fields = market_fields(BUY)
        clicks = []
        values = []

        def click(control):
            clicks.append(control[0])
            return True

        def replace(value):
            values.append(value)
            fields["mods"] = (value, 51, 384)
            return True

        text = "Level of all Skill Gems, Life 60+"
        self.assertEqual(
            fill_reviewed_form([("mods", text)], lambda: fields, click, replace),
            (True, True),
        )
        self.assertEqual(values, [text])
        self.assertEqual(clicks, ["Level of all Skill Gems", "Search"])

    def test_empty_name_replaces_stale_name_without_clearing_form(self):
        fields = market_fields(BUY)
        fields["name"] = ("Old item", 52, 229)
        clicks = []
        values = []

        def click(control):
            clicks.append(control[0])
            return True

        def replace(value):
            values.append(value)
            fields["name"] = ("Name or base", 52, 229)
            return True

        result = fill_reviewed_form(
            [("name", ""), ("mods", "Level of all Skill Gems")],
            lambda: fields,
            click,
            replace,
        )
        self.assertEqual(result, (True, True))
        self.assertEqual(values, [""])
        self.assertEqual(clicks, ["Old item", "Search"])

    def test_tier_glyph_ocr_alias_requires_confirmed_input(self):
        fields = market_fields(BUY)
        fields["mods"] = ("Life 60+, Fire Resistance Tl", 51, 384)
        typed = []
        clicks = []
        result = fill_reviewed_form(
            [("mods", "Life 60+, Fire Resistance T1")],
            lambda: fields,
            lambda value: (clicks.append(value[0]), True)[1],
            lambda value: (typed.append(value), True)[1],
        )
        self.assertEqual(result, (True, True))
        self.assertEqual(typed, ["Life 60+, Fire Resistance T1"])
        self.assertEqual(clicks[-1], "Search")
        fields["mods"] = ("Life 50+, Fire Resistance Tl", 51, 384)
        self.assertEqual(
            fill_reviewed_form(
                [("mods", "Life 60+, Fire Resistance T1")],
                lambda: fields,
                lambda _: True,
                lambda _: True,
            ),
            (False, False),
        )

    def test_focus_loss_or_autocomplete_never_submits(self):
        clicks = []
        fields = market_fields(BUY)

        def click(control):
            clicks.append(control[0])
            return True

        def lose_focus(_):
            fields.clear()
            return False

        self.assertEqual(
            fill_reviewed_form(
                [("mods", "Life 60+")], lambda: fields, click, lose_focus
            ),
            (False, False),
        )
        fields = market_fields(BUY)
        # A suggestion cannot confirm the editable row's value.
        self.assertEqual(
            fill_reviewed_form(
                [("mods", "Life 60+")], lambda: fields, click, lambda _: True
            ),
            (False, False),
        )
        self.assertNotIn("Search", clicks)

    def test_fill_only_never_submits_broader_search(self):
        fields = market_fields(BUY)
        clicks = []
        text = "Life 60+"

        def replace(value):
            fields["mods"] = (value, 51, 384)
            return True

        self.assertEqual(
            fill_reviewed_form(
                [("mods", text)],
                lambda: fields,
                lambda field: (clicks.append(field[0]), True)[1],
                replace,
                submit=False,
            ),
            (True, False),
        )
        self.assertEqual(fields["mods"][0], text)
        self.assertNotIn("Search", clicks)


if __name__ == "__main__":
    unittest.main()
