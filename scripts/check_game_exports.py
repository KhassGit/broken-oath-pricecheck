"""Replay game clipboard captures with the shipped catalog, including in CI."""

import json
from pathlib import Path
import sys
import unittest

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "scanner"))
from clipboard_item import parse_item

data = json.loads((root / "desktop/guides/cubeItems.json").read_text(encoding="utf-8"))
bases = {v["id"]: v["name"] for v in data["bases"]}
slots = {v["id"]: [v["slot"]] for v in data["bases"]}
implicit_lines = {v["id"]: v.get("implicit", []) for v in data["bases"]}
uniques = {
    v["id"]: (v["name"], v["base"], [line["label"] for line in v["lines"]])
    for v in data["uniques"]
}


class GameExports(unittest.TestCase):
    def test_game_exports(self):
        for file, base, uid, explicit, implicit in (
            ("frostgrave-maul", "ash_greatmace_7", "u200_frostgrave_maul", 5, 2),
            ("hollow-saint", "ritual_chest_7", "u200_hollow_saint_garb", 4, 1),
            ("last-legion", "chain_belt", "standard_of_the_last_legion", 7, 1),
            ("doom-shroud", "chain_chest_7", "", 6, 1),
            ("chisel-idol", "idol_chisel", "", 2, 0),
        ):
            with self.subTest(file=file):
                sample = (
                    Path(__file__).parent / "fixtures" / (file + ".txt")
                ).read_text(encoding="utf-8")
                result = parse_item(sample, bases, uniques, implicit_lines, slots)
                self.assertEqual(result[:2], (base, uid))
                self.assertEqual((len(result[4]), len(result[5])), (explicit, implicit))

    def test_quiet_ward_display_range(self):
        item = next(u for u in data["uniques"] if u["id"] == "crown_of_the_quiet_ward")
        (line,) = [mod for mod in item["lines"] if mod["key"][0] == "EnergyShieldMore"]
        self.assertEqual((line["lo"], line["hi"]), (0.4, 0.5))

    def test_magic_idol_names(self):
        for key, name in bases.items():
            if key.startswith("idol_"):
                with self.subTest(base=key):
                    result = parse_item(
                        f"Thunder-veined {name} of Chant\nRarity: Magic · Idol 1x2",
                        bases,
                        uniques,
                        implicit_lines,
                        slots,
                    )
                    self.assertEqual(result[0], key)


if __name__ == "__main__":
    unittest.main()
