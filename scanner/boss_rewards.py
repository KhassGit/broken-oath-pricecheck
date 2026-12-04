"""Export named reward rolls used by the shipping boss death handlers."""

import json


def boss_rewards(data):
    def read(path):
        return json.loads((data / path).read_bytes())

    loot = read("Gameplay/scaling.json")["Loot"]
    pinnacle = read("Rifts/pinnacle91.json")
    core = read("Rifts/core_ruptures.json")
    uniques = read("Items/uniques.json")["uniques"]
    names = {r["Id"]: r["Name"] for r in uniques}
    bases = {r["Id"]: r for r in read("Items/item_bases.json")["bases"]}
    sources = read("Items/chase_sources113.json")["Sources"]
    reserved = {r["Unique"] for r in sources}
    pools = {}

    def add(row, category, weight=1):
        item_id = row["Id"]
        pools.setdefault(category, []).append(
            [item_id, names[item_id], weight, row["Level"]]
        )

    for r in uniques:
        uid = r["Id"]
        base = bases.get(r["BaseId"])

        if r.get("Primal") and r.get("DropWeight", 0) > 0:
            add(r, "primal", r["DropWeight"])
        if not base:
            continue
        if r["BaseId"] == "dwarven_rune" and not r.get("Core"):
            count_stats = {
                "Chains",
                "TotemCount",
                "OrbitCount",
                "MinionCap",
                "WaveCount",
                "Projectiles",
                "Afterimages",
                "TrapCount",
                "OrbCount",
            }
            counted = any(
                m["Mod"]["Stat"] in count_stats
                and m["Mod"]["Mode"] == "Flat"
                and max(m.get("Max", 0), m["Mod"].get("Value", 0)) >= 1
                for m in r["Mods"]
            )
            add(r, "dwarven_red", 0.125 if counted else 1)
        # Shipping DefaultGame.ini, r114.REDS RetiredPool38.
        if (
            r.get("Core") in ("sigil_unmade", "sundered_sky")
            and uid != "core_oathwardens_chain"
        ):
            add(r, "land:" + r["Core"])
        if uid.startswith("community_"):
            add(r, "community_red")
        if base["Slot"] == "Idol" and not r.get("Core") and uid not in reserved:
            add(r, "idol_unique")
        if r.get("DwarvenSockets", 0) > 0 and not r.get("Chase"):
            add(r, "deep_forged")
        if not r.get("Core") and (
            r.get("Signature")
            or (
                r.get("DropWeight", 0) > 0
                and r["Level"] >= 60
                and not any(
                    r.get(k) for k in ("Primal", "Chase", "Limited", "DwarvenSockets")
                )
            )
        ):
            add(r, "signature_red")
    bosses = {}
    for boss in pinnacle["Bosses"]:
        pool = boss["Uniques"]
        assert len(set(pool)) == len(pool) and boss["Own"] not in pool
        bosses[boss["Title"]] = {
            "id": boss["Id"],
            "own": names[boss["Own"]],
            "alternates": [names[i] for i in pool],
        }
    chase = {}
    for row in read("Items/chase_sources113.json")["Sources"]:
        if row["Source"] in ("Pinnacle", "Core"):
            chase.setdefault(row.get("Boss") or row["Source"], []).append(
                [names[row["Unique"]], row["MinRL"], row["OneIn"]]
            )
    return {
        "bosses": bosses,
        "chase": chase,
        "unlock": pinnacle["UnlockLevel"],
        "uber": pinnacle["UberLevel"],
        "own": pinnacle["OwnChance"],
        "uberOwn": pinnacle["UberOwnChance"],
        "jackpot": core["JackpotChance"],
        "weights": core["JackpotWeights"],
        "pools": pools,
        "corePrimal": loot["CorePrimalChance"],
        "lordPrimal": loot["LordPrimalChance"],
        "deepForge": core["DeepForgeChance"],
        "coreChase": [
            [r["Unique"], names[r["Unique"]], r["MinRL"], r["OneIn"]]
            for r in sources
            if r["Source"] == "Core"
        ],
    }
