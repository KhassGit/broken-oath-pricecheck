"""Exercise the actual item catalog with generated exports and captured game exports."""

from pathlib import Path
import re
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
import pricecheck as p
from catalog import BASE_IMPLICITS, BASE_FILTERS
from clipboard_item import parse_item


def parse(text):
    return parse_item(
        text, p.BASE, p.UNIQUE, BASE_IMPLICITS, BASE_FILTERS, p.PRIMAL_UNIQUES
    )


class ClipboardItems(unittest.TestCase):
    def test_all_catalog_bases(self):
        self.assertGreater(len(p.BASE), 600)
        for key, name in p.BASE.items():
            with self.subTest(key=key):
                slot = BASE_FILTERS.get(key, [""])[0]
                self.assertEqual(
                    parse(f"Test\n{name} · Rare {slot}\n--------\n+5 to Strength")[0],
                    key,
                )

    def test_unique_catalog(self):
        for uid, (name, base, *_) in p.UNIQUE.items():
            with self.subTest(uid=uid):
                if base not in p.BASE:
                    continue
                text = f"{name}\n{p.BASE[base]} · Unique"
                result = parse(text)
                matches = [k for k, v in p.UNIQUE.items() if v[:2] == [name, base]]
                if len(matches) > 1:
                    self.assertIsNone(result)
                else:
                    self.assertEqual(result[:2], (base, uid))

    def test_catalog_variant_signatures(self):
        for uid, (name, base, mods) in p.UNIQUE.items():
            with self.subTest(uid=uid):
                state = "Primal" if uid in p.PRIMAL_UNIQUES else "Non-Primal"
                text = (
                    f"{name}\n{p.BASE[base]} · Unique · {state}\n--------\n"
                    + "\n".join(mods)
                )
                self.assertEqual(parse(text)[:2], (base, uid))

    def test_doom_shroud(self):
        result = parse(
            (Path(__file__).parent / "fixtures" / "doom-shroud.txt").read_text(
                encoding="utf-8"
            )
        )
        self.assertEqual(result[:4], ("chain_chest_7", "", "Rare", "Doom Shroud"))
        self.assertEqual(len(result[4]), 6)
        self.assertEqual(result[5], ["+8% to all Elemental Resistances"])
        self.assertIn("+96 to maximum Energy Shield (this item only)", result[4])
        self.assertIsNone(result[7])

    def test_pricecheck_entry_point(self):
        from unittest.mock import patch
        import service

        sample = (Path(__file__).parent / "fixtures" / "doom-shroud.txt").read_text(
            encoding="utf-8"
        )
        with (
            patch.object(p, "foreground_game", return_value=True),
            patch(
                "clipboard_item.fresh_text",
                side_effect=[sample, None, "unrelated text"],
            ),
            patch.object(service, "emit") as send,
        ):
            service.capture()
            event = send.call_args.kwargs
            self.assertEqual(event["source"], "clipboard")
            self.assertEqual(event["rolls"]["X × Othala"], [2])
            self.assertEqual(len(event["rolls"]), 7)
            self.assertEqual(event["origins"]["+X to Intelligence"], "Crafted")
            self.assertNotIn("es_global", event["mods"]["+X to maximum Energy Shield"])
            for _ in range(2):
                service.capture()
                self.assertEqual(send.call_args.args, ("unreadable",))

    def test_separate_rarity_line_for_every_base(self):
        for key, name in p.BASE.items():
            slot = BASE_FILTERS.get(key, [""])[0]
            with self.subTest(key=key):
                self.assertEqual(
                    parse(f"Test\n{name}\nRarity: Rare · {slot or 'Gear'}")[0], key
                )

    def test_unique_mod_values(self):
        import json
        from catalog import display_number, item_dir, render_mod, search_template

        records = json.loads((item_dir() / "uniques.json").read_bytes())["uniques"]
        for record in records:
            uid = record["Id"].lower()
            for data, mod in zip(record["Mods"], p.UNIQUE[uid][2], strict=True):
                axes = re.findall(r"\b[XY]\b", mod)
                if not axes:
                    continue
                for edge in ("Min", "Max"):
                    with self.subTest(uid=uid, mod=mod, edge=edge):
                        x, y = data.get(edge, 0), data.get(edge + "2", 0)
                        name = search_template(mod)
                        text = render_mod(mod, x, y)
                        rolls = p.detected_rolls([text], [name], ocr=False)
                        self.assertEqual(
                            rolls.get(name),
                            [display_number(x if axis == "X" else y) for axis in axes],
                        )

    def test_vowbound_search_values(self):
        from unittest.mock import patch
        import service

        text = (Path(__file__).parent / "fixtures/last-legion.txt").read_text(
            encoding="utf-8"
        )
        with patch.object(service, "emit") as send:
            service.item(*parse(text))
        event = send.call_args.kwargs
        self.assertEqual(event["rolls"]["X% increased Movement Speed"], ["-6"])
        self.assertEqual(event["origins"]["+X to maximum Energy Shield"], "Vow 1")
        self.assertEqual(event["rolls"]["+X to maximum Energy Shield"], ["49"])
        self.assertEqual(event["origins"]["+X to Intelligence"], "Vow 2")

    def test_socket_effects_are_separate_from_native_affixes(self):
        from unittest.mock import patch
        import service

        text = (Path(__file__).parent / "fixtures/sorrow-bite.txt").read_text(
            encoding="utf-8"
        )
        with patch.object(service, "emit") as send:
            service.item(*parse(text), socket_info=service.clipboard_sockets(text))
        event = send.call_args.kwargs
        self.assertEqual(event["socketInfo"]["count"], 2)
        self.assertEqual(
            event["socketInfo"]["effects"]["othala"],
            ["+0.5 to Level of all Skill Gems"] * 2,
        )
        self.assertEqual(event["rolls"]["+X to Level of all Skill Gems"], ["2"])
        self.assertEqual(event["rolls"]["X × Othala"], [2])
        self.assertEqual(event["sides"]["X × Othala"], "Rune")
        self.assertEqual(event["origins"]["+X to Intelligence"], "Crafted")

    def test_invalid_export(self):
        for text in ("", "copied chat", "Title\nUnknown · Rare Chest", "x" * 32769):
            self.assertIsNone(parse(text))


if __name__ == "__main__":
    unittest.main()
