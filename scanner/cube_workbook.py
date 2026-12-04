import json

import catalog

# Advanced in-game tooltip evidence, keyed by stable item and modifier identity.
VERIFIED_ROLLS = {
    ("crown_of_the_quiet_ward", "EnergyShieldMore"): (
        "{v}% more Damage for every 1,000 maximum Energy Shield you have (adds with similar bonuses)",
        (2, 2.5),  # legacy item table
        (0.4, 0.5),  # displayed range, observed Dec 3 2026
    ),
}


def apply_verified_rolls(definitions):
    for (uid, stat), (text, legacy, displayed) in VERIFIED_ROLLS.items():
        matches = [
            mod
            for item in definitions
            if item["Id"] == uid
            for mod in item.get("Mods", [])
            if mod["Mod"]["Stat"] == stat
        ]
        if len(matches) == 1:
            line = matches[0]
            raw = (line.get("Min"), line.get("Max"))
            if (
                line.get("Text") == text
                and line["Mod"].get("Mode") == "Flat"
                and not line["Mod"].get("Tags")
                and not line["Mod"].get("bLocal")
                and raw in (legacy, displayed)
            ):
                line["Min"], line["Max"] = displayed
                continue
        raise ValueError(
            f"Recheck the in-game tooltip for {uid}/{stat} before exporting"
        )


def workbook():
    _, uniques, labels = catalog.load()
    folder = catalog.item_dir()

    def read(name, key):
        return json.loads((folder / (name + ".json")).read_text("utf-8-sig"))[key]

    def signature(mod):
        return [
            mod["Stat"],
            mod["Mode"],
            sorted(mod.get("Tags", [])),
            mod.get("bLocal", False),
        ]

    bases = [
        {
            "id": b["Id"],
            "name": b["Name"],
            "level": b.get("Level", 1),
            "slot": b["Slot"],
            "kind": b.get("Class"),
            "tags": b.get("Tags", []),
            "implicit": catalog.BASE_IMPLICITS.get(b["Id"], []),
            "art": b.get("Art", b["Id"]),
        }
        for b in read("item_bases", "bases")
    ]
    shards = {r["Unique"]: r["N"] for r in read("red_shards", "Shards")}
    reds = []
    definitions = read("uniques", "uniques")
    apply_verified_rolls(definitions)
    for u in definitions:
        lines = []
        for label, a in zip(uniques[u["Id"].lower()][2], u.get("Mods", [])):
            lo, hi = a.get("Min", 0), a.get("Max", 0)
            lines.append(
                dict(
                    label=label,
                    **(
                        {"description": a["Text"]}
                        if a.get("Text") and a["Text"] != label
                        else {}
                    ),
                    key=signature(a["Mod"]),
                    lo=lo,
                    hi=hi,
                    lo2=a.get("Min2", 0),
                    hi2=a.get("Max2", 0),
                )
            )
        reds.append(
            {
                "id": u["Id"],
                "name": u["Name"],
                "base": u["BaseId"],
                "level": u["Level"],
                "shards": shards.get(u["Id"], 0),
                "dropWeight": u["DropWeight"],
                "flavour": u.get("Flavour", ""),
                "art": u.get("Art", u["Id"]),
                "lines": lines,
            }
        )
    jewels = read("runes", "jewels")
    mods = []
    for k, a in catalog.AFFIX_DEFS.items():
        if (
            a.get("Type") not in ("Prefix", "Suffix")
            or not a.get("Weight")
            or not a.get("Tiers")
            or k.startswith("riven95_")
        ):
            continue
        mod = a["Mod"]
        tiers = {
            i: [
                t["Min"],
                t["Max"],
                t.get("Min2", 0),
                t.get("Max2", 0),
                t["ILvl"],
                t.get("Weight", 1),
            ]
            for i, t in enumerate(a["Tiers"], 1)
        }
        r = catalog.AFFIX_DEFS.get("riven95_" + k)
        if r:
            t = r["Tiers"][0]
            tiers[0] = [
                t["Min"],
                t["Max"],
                t.get("Min2", 0),
                t.get("Max2", 0),
                t["ILvl"],
                0,
            ]
        families = [
            j["Name"].split()[1]
            for j in jewels
            if j["Tier"] == 1
            and any(
                x["Stat"] == mod["Stat"]
                and (
                    not x.get("Tags")
                    or set(x["Tags"]).intersection(mod.get("Tags", []))
                )
                for x in j.get("Weapon", [])
            )
        ]
        mods.append(
            {
                "id": k,
                "label": labels[k],
                "side": a["Type"],
                "group": a["Group"],
                "key": signature(mod),
                "tags": a.get("BaseTags", []),
                "exclude": a.get("ExcludeTags", []),
                "tiers": tiers,
                "weight": a["Weight"],
                "families": families,
            }
        )
    return {
        "bases": bases,
        "uniques": reds,
        "mods": mods,
        "jewels": [
            {
                "name": j["Name"],
                "tier": j["Tier"],
                "family": j["Name"].split()[1],
                "weight": j["Weight"],
            }
            for j in jewels
        ],
        "runes": [
            {"name": j["Name"], "tier": j["Tier"]} for j in read("runes", "runes")
        ],
    }
