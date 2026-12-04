"""Audit Riven rolls against the locally installed game's current affix catalog."""

import sys
from pathlib import Path
from textwrap import wrap

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
import pricecheck
import service
from catalog import AFFIX_DEFS, render_mod
from PIL import Image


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
    skeleton = pricecheck.label("", "idol_grand_skeleton_plus")
    service.item(
        "", "", "Magic", "Idol", ["+1 to maximum Skeleton Warriors T1"], [], "trade"
    )
    assert "idol_grand_skeleton_plus" in payload["mods"][skeleton]
    for lines in (
        ["+1 to maximum Skeleton Warriors T1"],
        ["+1 to maximum", "Skeleton Warriors T1", "+13% to Poison Resistance T2"],
    ):
        marks = {}
        assert pricecheck.detected_rolls(lines, [skeleton], marks) == {skeleton: ["1"]}
        assert marks[skeleton][0] == "T1"
    assert not pricecheck.detected_rolls(
        ["+1 to maximum Skeleton Mages T1"], [skeleton]
    )
    bow = "Projectile Bow Skills fire X additional Projectiles"
    for count, noun in [(1, "Projectile"), (2, "Projectiles")]:
        marks = {}
        lines = [f"Projectile Bow Skills fire {count}", f"additional {noun} T1"]
        assert pricecheck.detected_rolls(lines, [bow], marks) == {bow: [str(count)]}
        assert marks[bow][0] == "T1"
    trap_fixture = Path(__file__).parent / "fixtures" / "snare-idol.png"
    with Image.open(trap_fixture) as image:
        service.scan(trap_fixture.resolve(), image, (1000, 56))
    trap = pricecheck.label("", "idol_grand_trap_plus")
    crit = "X% increased Critical Strike Chance"
    assert payload["rolls"] == {trap: ["1"], crit: ["22"]}
    for tooltip in (
        "+1 to maximum Traps for each Trap skill T1",
        "+1 to maximum Traps (shared by all your Trap skills, at most 10 Traps) T1",
    ):
        marks = {}
        assert pricecheck.detected_rolls([tooltip], [trap], marks) == {trap: ["1"]}
        assert marks[trap][0] == "T1"
    assert not pricecheck.detected_rolls(["+1 to maximum Traps unrelated T1"], [trap])
    assert payload["tiers"][trap][0] == "T1"
    assert payload["tiers"][crit][0] == "T2"
    assert not payload["scanWarnings"], payload["scanWarnings"]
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
        assert label in pricecheck.riven_templates(), key
        for offset in range(1, len(text.split())):
            words = text.split()
            lines = [" ".join(words[:offset]), " ".join(words[offset:]) + " T0"]
            assert pricecheck.detected_rolls(lines, [label]) == rolls, (key, offset)
    for family in (
        ("Armour", "Evasion"),
        ("Armour", "EnergyShield"),
        ("Evasion", "EnergyShield"),
    ):
        for label in pricecheck.local_defence_labels(family):
            assert label in pricecheck.riven_templates(), label
    fixture = Path(__file__).parent / "fixtures" / "wyrm-fang.png"
    compact = fixture.with_name("skeleton-warriors-compact.png").resolve()
    with Image.open(compact) as image:
        service.scan(compact, image, (45, 65))
    assert payload["rolls"][skeleton] == ["1"], payload["rolls"]
    assert payload["tiers"][skeleton][0] == "T1"
    with Image.open(fixture) as image:
        service.scan(fixture, image, (image.width - 1, image.height // 2))
    physical = "X% increased Physical Damage"
    assert payload["title"] == "Wyrm Fang", payload["title"]
    assert payload["rolls"].get(physical) == ["202"], payload["rolls"]
    assert payload["tiers"][physical] == ["T0", "188\u2013204"], payload["tiers"]
    assert payload["rolls"]["Adds X to Y Lightning Damage"] == ["33", "62"]
    fixture = fixture.with_name("gloom-march.png")
    with Image.open(fixture) as image:
        service.scan(fixture, image, (390, 45))
    cold = "Adds X to Y Cold Attack Damage"
    assert payload["rolls"][cold] == ["10", "57"]
    assert payload["tiers"][cold] == ["T1", "9\u201310 / 47\u201358"]
    assert "attack_added_cold" in payload["mods"][cold]
    assert "Adds X to Y Cold Damage" not in payload["rolls"]
    fixture = fixture.with_name("dusk-coat.png")
    with Image.open(fixture) as image:
        service.scan(fixture, image, (image.width - 1, image.height // 2))
    assert payload["title"] == "Dusk Coat", payload["title"]
    for label, value in (
        ("+X to Evasion Rating", "322"),
        ("Regenerate X Life per second", "41"),
    ):
        assert payload["rolls"].get(label) == [value], payload["rolls"]
        assert payload["tiers"][label][0] == "T0", payload["tiers"]
    assert payload["rolls"]["X% increased Armour and Evasion"] == ["78"]
    fixture = fixture.with_name("ash-hold.png")
    with Image.open(fixture) as image:
        service.scan(fixture, image, (image.width - 1, image.height // 2))
    hybrid = "X% increased Evasion and Energy Shield"
    assert payload["rolls"].get(hybrid) == ["127"], payload["rolls"]
    assert payload["tiers"][hybrid][0] == "T0", payload["tiers"]
    assert "riven95_defence_inc" in payload["mods"][hybrid]
    assert any("Poison Damage" in line for line in payload["implicit"]), payload[
        "implicit"
    ]
    physical_attack = "Adds X to Y Physical Attack Damage"
    for name, rank in {
        physical_attack: "T3",
        "Adds X to Y Lightning Attack Damage": "T1",
        "+X to Dexterity": "T1",
        "Regenerate X Life per second": "T3",
        "X% increased Cast Speed": "T1",
    }.items():
        assert payload["tiers"][name][0] == rank, payload["tiers"]
    for filename, title in [
        ("thorn-path.png", "Thorn Path"),
        ("shade-thane.png", "Shade-thane's Ancestor Idol of the Glacier Hold"),
    ]:
        example = fixture.with_name(filename)
        with Image.open(example) as image:
            service.scan(example, image, (image.width - 1, image.height // 2))
        assert payload["title"] == title, payload["title"]
        if filename == "thorn-path.png":
            assert payload["rolls"]["+X to Evasion Rating"] == ["161"]
            assert payload["tiers"]["+X to Evasion Rating"][0] == "T0"
            assert any(
                "Movement Speed" in k and v == ["38"]
                for k, v in payload["rolls"].items()
            )
        else:
            assert payload["base"] == "idol_ancestor"
            assert any(
                "Afterimage" in k and v == ["1"] for k, v in payload["rolls"].items()
            )
            assert payload["rolls"]["+X% to Cold Resistance"] == ["13"]
    label = "+X to Evasion Rating"
    assert pricecheck.detected_rolls(["18+161 to Evasion Rating T0"], [label])[
        label
    ] == ["161"]
    from unittest.mock import patch

    amulet = fixture.with_name("oath-heart.png")
    original_ocr = pricecheck.recognize

    def drop_fire_line(path):
        rows = original_ocr(path)
        if Path(path) == amulet:
            return [r for r in rows if "increased Fire Damage" not in r["text"]]
        return rows

    with (
        patch.object(pricecheck, "recognize", side_effect=drop_fire_line),
        Image.open(amulet) as image,
    ):
        service.scan(amulet, image, (image.width - 1, image.height // 2))
    assert payload["rolls"]["X% increased Fire Damage"] == ["73"], payload["rolls"]
    assert payload["tiers"]["X% increased Fire Damage"][0] == "T0"
    from tempfile import TemporaryDirectory

    with TemporaryDirectory() as tmp, Image.open(amulet) as image:
        hidden = Path(tmp) / "missing-row.png"
        image.paste((43, 37, 29), (42, 220, 283, 244))
        image.save(hidden)
        service.scan(hidden, image, (image.width - 1, image.height // 2))
        assert {"row": 4, "tier": "T4", "text": ""} in payload["scanWarnings"], payload[
            "scanWarnings"
        ]
        assert "+X to Dexterity" not in payload["rolls"]
    with TemporaryDirectory() as tmp, Image.open(fixture) as image:
        hidden = Path(tmp) / "hidden-tier.png"
        image.paste((44, 38, 30), (309, 224, 339, 250))
        image.save(hidden)
        service.scan(hidden, image, (image.width - 1, image.height // 2))
        assert payload["tiers"][physical_attack][0] == "≈T2", payload["tiers"]
    for element in ("Cold", "Lightning", "Fire", "Physical"):
        attack = f"Adds X to Y {element} Attack Damage"
        local = f"Adds X to Y {element} Damage"
        assert pricecheck.detected_rolls(
            [f"Adds IO to 57 {element} T1", "Damage to Attacks"], [attack, local]
        ) == {attack: ["10", "57"]}
    print(
        f"Verified {len(keys)} Riven affixes, including search with an empty market snapshot."
    )


if __name__ == "__main__":
    main()
