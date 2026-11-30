"""Export the offline cube workbook from the locally installed item tables."""

import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "scanner"))
import catalog

names, uniques, labels = catalog.load()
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
    dict(
        id=b["Id"],
        name=b["Name"],
        slot=b["Slot"],
        kind=b.get("Class"),
        tags=b.get("Tags", []),
        implicit=catalog.BASE_IMPLICITS.get(b["Id"], []),
        art=b.get("Art", b["Id"]),
    )
    for b in read("item_bases", "bases")
]
reds = []
for u in read("uniques", "uniques"):
    lines = []
    for label, a in zip(uniques[u["Id"].lower()][2], u.get("Mods", [])):
        lines.append(
            dict(
                label=label,
                key=signature(a["Mod"]),
                lo=a.get("Min", 0),
                hi=a.get("Max", 0),
            )
        )
    reds.append(
        dict(
            id=u["Id"],
            name=u["Name"],
            base=u["BaseId"],
            art=u.get("Art", u["Id"]),
            lines=lines,
        )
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
            and (not x.get("Tags") or set(x["Tags"]).intersection(mod.get("Tags", [])))
            for x in j.get("Weapon", [])
        )
    ]
    mods.append(
        dict(
            id=k,
            label=labels[k],
            side=a["Type"],
            group=a["Group"],
            key=signature(mod),
            tags=a.get("BaseTags", []),
            exclude=a.get("ExcludeTags", []),
            tiers=tiers,
            weight=a["Weight"],
            families=families,
        )
    )
data = dict(
    bases=bases,
    uniques=reds,
    mods=mods,
    jewels=[
        dict(
            name=j["Name"],
            tier=j["Tier"],
            family=j["Name"].split()[1],
            weight=j["Weight"],
        )
        for j in jewels
    ],
    runes=[dict(name=j["Name"], tier=j["Tier"]) for j in read("runes", "runes")],
)
(root / "desktop/guides/cubeItems.json").write_text(
    json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
