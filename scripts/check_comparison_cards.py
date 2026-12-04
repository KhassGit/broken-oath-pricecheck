"""Replay a stash ring against two closer equipped-ring OCR headers."""

import sys
import unittest
from pathlib import Path
from unittest.mock import patch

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
    return [{"text": text, "x": [x + dx], "y": [y + dy]} for dx, dy, text in rows]


class ComparisonTests(unittest.TestCase):
    def scan(self, lines, cursor):
        with (
            patch.object(service.p, "recognize", return_value=lines),
            patch.object(service, "emit") as emit,
        ):
            service.scan(None, None, cursor)
        return emit.call_args

    def test_wrapped_iaido_title_from_screenshot(self):
        from PIL import Image

        fixture = Path(__file__).parent / "fixtures" / "seal-iaido.png"
        with Image.open(fixture) as image, patch.object(service, "emit") as emit:
            service.scan(fixture, image, (320, 80))
        self.assertEqual(emit.call_args.kwargs["uid"], "u200_seal_of_the_iaido_master")
        self.assertEqual(emit.call_args.kwargs["base"], "idol_ancestor")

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
                    lines.append({"x": [x], "y": [180], "text": "PRIMAL"})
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
            {"x": [541], "y": [437], "text": "Wyrmblade"},
            {"x": [542], "y": [470], "text": "of the Black Oath"},
            {"x": [542], "y": [502], "text": "Unique Oathkeeper Blade · Tier 2"},
        ]
        item = self.scan(lines, (915, 573)).kwargs
        self.assertEqual(item["uid"], "wyrmblade_of_the_black_oath")
        self.assertEqual(item["base"], "greatsword_6")

    def test_clipped_unique_header_requires_matching_base(self):
        rows = [
            {"x": [301], "y": [342], "text": "hadowsilk Wraps"},
            {"x": [301], "y": [367], "text": "nique Hunter Gloves - Tier"},
        ]
        self.assertEqual(self.scan(rows, (580, 360)).kwargs["uid"], "shadowsilk_wraps")
        self.assertEqual(
            self.scan(
                rows + [{"x": [301], "y": [387], "text": "PRIMAL"}], (580, 360)
            ).kwargs["uid"],
            "shadowsilk_wraps_primal",
        )
        rows[1]["text"] = "nique Runed Circlet - Tier"
        self.assertEqual(self.scan(rows, (580, 360)).args, ("unreadable",))

    def test_three_line_title(self):
        rows = ["Wyrmblade", "of the Black", "Oath", "Unique Oathkeeper Blade"]
        lines = [{"x": [60], "y": [25 + 33 * i], "text": t} for i, t in enumerate(rows)]
        self.assertEqual(
            self.scan(lines, (52, 85)).kwargs["uid"], "wyrmblade_of_the_black_oath"
        )

    def test_wrapped_emberforged_title(self):
        rows = ["Emberforged The", "Debt Collector", "Unique Astral Codex · Tier 2"]
        lines = [{"x": [60], "y": [25 + 33 * i], "text": t} for i, t in enumerate(rows)]
        self.assertEqual(
            self.scan(lines, (52, 85)).kwargs["uid"], "chaos_debt_collector"
        )

    def test_wrapped_rare_base(self):
        rows = ["Gloom Halo", "Rare Core Touched", "Phantom Circlet"]
        lines = [{"x": [60], "y": [40 + 32 * i], "text": t} for i, t in enumerate(rows)]
        self.assertEqual(
            self.scan(lines, (52, 85)).kwargs["base"], "ct_linger_leather_helm_7"
        )

    def test_tooltip_beats_market_row_and_finds_late_primal(self):
        for marker_x, expected in [(430, "dreadcrown_primal"), (50, "dreadcrown")]:
            rows = [
                (50, 84, "Dreadcrown"),
                (430, 80, "Dreadcrown"),
                (430, 112, "Unique Runed Circlet"),
                (430, 170, "Item Level 84"),
                (marker_x, 231, "PRIMAL"),
            ]
            lines = [{"x": [x], "y": [y], "text": t} for x, y, t in rows]
            self.assertEqual(self.scan(lines, (50, 84)).kwargs["uid"], expected)

    def test_only_comparison_visible(self):
        result = self.scan(
            card(510, 100, "Worn Band", 42, "CURRENTLY EQUIPPED"), (510, 160)
        )
        self.assertEqual(result.args, ("unreadable",))


class UniqueOcrReplay(unittest.TestCase):
    def test_ambiguous_names_and_two_damaged_fields_are_rejected(self):
        titles = {"winter crown": [("helm", "a")], "winter crowl": [("helm", "b")]}
        for name, base in (
            ("Winter Crowx", "Steel Helmet"),
            ("Winter Crowx", "Steeel Helmet"),
        ):
            lines = [
                {"text": name, "x": 20, "y": 20},
                {"text": "Unique " + base, "x": 20, "y": 48},
            ]
            self.assertFalse(
                service.p.equipment_candidates(
                    lines, (25, 25), titles, [("steel helmet", "helm")]
                )
            )

    def test_zoom_retry_with_unreadable_name_and_base(self):
        from PIL import Image

        read = service.p.recognize
        for filename, base in (
            ("ash-hold.png", "voidweave"),
            ("shade-thane.png", "idol_ancestor"),
            ("grave-rot.png", "dwarven_rune"),
        ):
            fixture = Path(__file__).parent / "fixtures" / filename
            calls = []

            def failed_first(path, calls=calls):
                calls.append(path.name)
                if len(calls) == 1:
                    return [
                        {"text": "Unreadab1e", "x": 10, "y": 16},
                        {"text": "Maqic Unreadab1e", "x": 12, "y": 48},
                    ]
                return read(path)

            with (
                self.subTest(filename=filename),
                Image.open(fixture) as img,
                patch.object(service.p, "recognize", side_effect=failed_first),
                patch.object(service, "emit") as emit,
            ):
                service.scan(fixture, img, (45, 65))
                self.assertEqual(calls[1], "tooltip-zoom.png")
                self.assertEqual(emit.call_args.args[0], "item")
                if filename == "ash-hold.png":
                    self.assertEqual(emit.call_args.kwargs["title"], "Ash Hold")
                else:
                    self.assertEqual(emit.call_args.kwargs["base"], base)

    def test_equipped_column_stays_excluded_if_zoom_misses_marker(self):
        from PIL import Image
        from zoom_ocr import enlarged_tooltip_lines

        original = [{"x": 50, "y": 20, "text": "CURRENTLY EQUIPPED"}]
        enlarged = [
            {"x": [100], "y": [90], "text": "Dreadcrown"},
            {"x": 100, "y": 140, "text": "Unique Runed Circlet"},
            {"x": 900, "y": 90, "text": "Ash Hold"},
        ]
        rows = enlarged_tooltip_lines(
            Image.new("RGB", (640, 300)), original, lambda path: enlarged
        )
        self.assertEqual(rows, [{"x": 450, "y": 45, "text": "Ash Hold"}])

    def test_title_and_base_recovery(self):
        from pathlib import Path
        from unittest.mock import patch

        import service
        from PIL import Image

        for filename, uid in (
            ("stormglass.png", "stormglass_circlet_primal"),
            ("dawnward.png", "dawnward_bulwark"),
        ):
            fixture = Path(__file__).parent / "fixtures" / filename
            with (
                self.subTest(filename=filename),
                Image.open(fixture) as img,
                patch.object(service, "emit") as emitted,
            ):
                service.scan(fixture, img, (45, 65))
                self.assertEqual(emitted.call_args.kwargs["uid"], uid)


if __name__ == "__main__":
    unittest.main()
