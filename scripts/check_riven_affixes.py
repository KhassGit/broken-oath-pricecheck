"""Audit Riven rolls against the locally installed game's current affix catalog."""

from pathlib import Path
import sys
from textwrap import wrap

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
from PIL import Image

import pricecheck
import service
from catalog import AFFIX_DEFS, render_mod


def main():
    keys = [key for key in AFFIX_DEFS if key.startswith("riven95_")]
    if not keys:
        raise SystemExit(
            "Install the game or set BROKEN_OATH_ITEMS before running this audit."
        )
    payload = {}
    service.market = (None, [], False)
    service.emit = lambda kind, **fields: payload.update(fields)
    service.item("", "", "", "", [], [], "trade")
    for key in keys:
        label = pricecheck.label("", key)
        assert key in payload["mods"][label], key
        tier = AFFIX_DEFS[key]["Tiers"][0]
        text = render_mod(label, tier["Min"], tier.get("Min2", 0))
        lines = wrap(text, width=24)
        lines[-1] += " T0"
        marks = {}
        rolls = pricecheck.detected_rolls(lines, [label], marks)
        assert float(rolls[label][0]) == tier["Min"], key
        assert marks[label][0] == "T0", key
        assert service.affix_rank(key, None) == 0, key
    fixture = Path(__file__).parent / "fixtures" / "wyrm-fang.png"
    with Image.open(fixture) as image:
        service.scan(fixture, image, (image.width - 1, image.height // 2))
    physical = "X% increased Physical Damage"
    assert payload["title"] == "Wyrm Fang", payload["title"]
    assert payload["rolls"].get(physical) == ["202"], payload["rolls"]
    assert payload["tiers"][physical] == ["T0", "188\u2013204"], payload["tiers"]
    assert payload["rolls"]["Adds X to Y Lightning Damage"] == ["33", "62"]
    print(
        f"Verified {len(keys)} Riven affixes, including search with an empty market snapshot."
    )


if __name__ == "__main__":
    main()
