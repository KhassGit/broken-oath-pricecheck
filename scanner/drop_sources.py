import json


def export(data):
    def rows(path, key):
        return json.loads((data / path).read_bytes())[key]

    items = {}
    definitions = rows("Items/uniques.json", "uniques")
    variants = rows("Rifts/biomes.json", "variants")
    biomes = {row["Id"]: row["Name"] for row in variants}
    shipped = {row["Id"] for row in variants if row.get("bShipped")}
    special = {
        "ancient_catacombs": "The Ancient Catacombs",
        "gnome_realms": "The Gnome Realms",
        "tundra95": "The Tundra Desert",
        "oathborn": "Oathborn · any kill in eligible Ruptures",
        "sigil_unmade": "Sigil of the Unmade",
    }
    for item in definitions:
        flags = [flag for flag in ("Primal", "Signature", "Chase") if item.get(flag)]
        items[item["Id"]] = {
            "weight": item["DropWeight"],
            "flags": flags,
            "sources": [],
        }

    def mark_boss(uid):
        items[uid]["bossDrop"] = True

    for guardian in rows("Rifts/bosses.json", "guardians"):
        chase = guardian.get("ChaseUnique")
        if chase in items:
            mark_boss(chase)
            items[chase]["sources"].append(guardian["Name"])
        for uid in guardian.get("SignatureUniques", []):
            if uid in items:
                mark_boss(uid)
                items[uid]["sources"].append(guardian["Name"])
    for entry in rows("Items/chase_sources113.json", "Sources"):
        source = entry.get("Boss", entry["Source"]).replace("_", " ").title()
        source = {
            "Rivenguardian": "Riven Guardian",
            "Rivenlord": "Riven Lord",
            "Pinnacle": "Any Pinnacle boss",
            "Core": "Core Guardian",
        }.get(source, source)
        if entry.get("MinRL"):
            source += f" · RL {entry['MinRL']}+"
        if entry.get("MinRivenTier"):
            source += f" · Riven T{entry['MinRivenTier']}+"
        if entry.get("OneIn"):
            source += f" · 1/{entry['OneIn']:,}"
        if entry["Unique"] in items:
            if entry["Source"] in {"Core", "Pinnacle", "RivenGuardian", "RivenLord"}:
                mark_boss(entry["Unique"])
            items[entry["Unique"]]["sources"].append(source)
    pinnacle = json.loads((data / "Rifts/pinnacle91.json").read_bytes())
    for boss in pinnacle["Bosses"]:
        for uid in [boss["Own"], *boss["Uniques"]]:
            if uid in items:
                mark_boss(uid)
                items[uid]["sources"].append(
                    f"{boss['Title']} · RL {pinnacle['UnlockLevel']}+"
                )

    for item in definitions:
        entry = items[item["Id"]]
        area = item.get("Core")
        if area in special or area in biomes:
            entry["sources"].append(special.get(area) or biomes[area])
        uid = item["Id"]
        # Named payout messages in the shipped Windows game (Slimeheart124,
        # Scab124, LastSquare124); these bypass chase_sources113.json.
        event = {
            "u200_slimeheart_idol": "Loot Slime",
            "u200_scab_of_the_wound": "Clean Wound closure",
            "u200_the_last_square": "The Tundra Desert · wave chest",
        }.get(uid)
        if event:
            entry["sources"].append(event)
        if uid.startswith("community_"):
            entry["sources"].extend(
                ["The Core · jackpot", "The Gnome Realms · jackpot"]
            )
        if uid in ("deep_forged_band", "deep_forged_torc"):
            mark_boss(uid)
            entry["sources"].extend(
                ["Core Lord", "Sigil of the Forge Below · Guardian"]
            )
        if uid.startswith(("idol_", "drune_")) and not area and not item.get("Chase"):
            entry["sources"].append("The Core · jackpot")
        if item.get("Primal"):
            entry["pool"] = "Primal"
            entry["sources"].append("The Core")
            if not area and item["DropWeight"] > 0:
                mark_boss(uid)
                entry["sources"].append("Riven Lord")
        elif item.get("Signature"):
            entry["pool"] = "Signature"
            entry["sources"].append("The Core")
        elif item["DropWeight"] > 0 and not any(
            item.get(key) for key in ("Core", "Limited", "Chase")
        ):
            entry["pool"] = "World"

    leans = json.loads((data / "Items/place_leans126.json").read_bytes())
    farm_names = {area: biomes[area] for area in shipped}
    core = json.loads((data / "Rifts/core_ruptures.json").read_bytes())
    if core["Enabled"] and not core["LandPoolOn"]:
        farm_names[core["Variant"]] = core["Name"]
    for area, uniques in leans["Places"].items():
        if area not in farm_names:
            continue
        for uid in uniques:
            if uid in items:
                items[uid]["favoured"] = {
                    "zone": farm_names[area],
                    "weightMultiplier": leans["Mult"],
                }
    return items
