"""Exercise the centered Dwarven Rune tooltip using representative OCR output."""

import sys
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
import service


def main():
    lines = [
        (81, 16, "Stonevow Dwarven Rune"),
        (116, 47, "Dwarven Rune • Rare"),
        (23, 79, "Market: ~20,000 gold each"),
        (22, 116, "+12 to maximum Life"),
        (22, 154, "+12 to maximum Energy Shield Tl [10-12]"),
        (22, 184, "+16 to maximum Mana Tl [15-18]"),
        (22, 212, "+10% to Critical Strike Multiplier"),
        (22, 243, "Tl [9-10]"),
        (22, 272, "7% increased Area of Effect Tl [6-8]"),
        (24, 309, "Right-click: set it into a Dwarven Rune"),
    ]
    words = [{"x": [x], "y": [y], "text": text} for x, y, text in lines]
    with (
        patch.object(service.p, "recognize", return_value=words),
        patch.object(service, "emit") as emitted,
    ):
        service.scan(None, None, (455, 22))
    card = emitted.call_args.kwargs
    assert (card["title"], card["base"], card["rarity"]) == (
        "Stonevow Dwarven Rune",
        "dwarven_rune",
        "Rare",
    )
    assert card["implicit"] == ["+12 to maximum Life"]
    assert len(card["rolls"]) == 4
    for key, roll in {
        "drune_es": "12",
        "drune_mana": "16",
        "drune_crit_multi": "10",
        "drune_area": "7",
    }.items():
        label = service.p.LABEL[key]
        assert card["rolls"][label] == [roll] and key in card["mods"][label]
        assert card["tiers"][label][0] == "T1"
    from PIL import Image

    fixture = Path(__file__).parent / "fixtures" / "grave-rot.png"
    with Image.open(fixture) as img, patch.object(service, "emit") as emitted:
        service.scan(fixture, img, (45, 65))
    unique = emitted.call_args.kwargs
    assert (unique["base"], unique["uid"], unique["rarity"]) == (
        "dwarven_rune",
        "drune_grave_rot",
        "Unique",
    ), unique
    assert unique["title"] == "Dwarven Rune of the Grave-Rot"
    assert unique["implicit"] == ["+12 to maximum Life"]
    for label, roll in zip(service.p.UNIQUE["drune_grave_rot"][2], ("1", "2", "-5")):
        assert unique["rolls"].get(label) == [roll], unique["rolls"]
    print("Verified Grave-Rot from an in-game tooltip capture.")
    print("Verified Stonevow title, base, implicit and all four T1 market modifiers.")


if __name__ == "__main__":
    main()
