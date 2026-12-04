"""Refresh the bundled game-backed Wiki and simulator inputs from one installation."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GUIDES = ROOT / "desktop/guides"
sys.path.insert(0, str(ROOT / "scanner"))
from boss_locations import boss_locations
from boss_rewards import boss_rewards
from drop_catalog import catalog
from guide_localization import GuideStrings, localize_note
from wiki_data import project


def save(name, value):
    (GUIDES / name).write_text(
        json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def load(name):
    return json.loads((GUIDES / name).read_bytes())


def refresh_passives(data):
    tree = json.loads((data / "Gameplay/passive_tree.json").read_bytes())
    grouped = {}
    for node in tree["nodes"]:
        for mod in node.get("Mods", []):
            key = (
                mod["Stat"],
                node["Name"],
                node["Region"],
                mod["Mode"],
                tuple(mod["Tags"]),
                mod["Value"],
            )
            grouped.setdefault(key, set()).add(node["Id"])
    stats = {}
    for (stat, name, region, mode, tags, value), ids in grouped.items():
        stats.setdefault(stat, []).append([name, region, mode, tags, value, len(ids)])
    save("passiveStatSources.json", stats)


def refresh(data, resources=()):
    refresh_passives(data)
    save("bossRewards.json", boss_rewards(data))
    result = project(data)
    save("bossLocations.json", boss_locations(data))
    index = load("gameIndex.json")
    index.update(gems=result["gems"], supports=result["supports"])
    loot = json.loads((data / "Gameplay/scaling.json").read_bytes())["Loot"]
    save(
        "guardianRoll.json",
        {
            k: loot[k]
            for k in ("GuardianUniqueChance", "UniqueFromML", "RarityUniqueShare")
        },
    )
    save("gameIndex.json", index)
    save("dropCatalog.json", catalog(data, index))
    combat = load("combatSnapshot.json")
    combat["scaling"] = result["scaling"]
    combat.update(build=result["build"], monsters={"monsters": result["monsters"]})
    save("combatSnapshot.json", combat)
    records = load("wikiRecords.json")
    next(r for r in records if r["id"] == "oathwords")["rows"] = result["words"]
    save("wikiRecords.json", records)
    save("forgeReference.json", result["forge"])
    old_notes = {r["id"]: r for r in load("codex.json")}
    installed_ids = {row["id"] for row in result["notes"]}
    curated_notes = [
        row
        for key, row in old_notes.items()
        if row.get("curated") and key not in installed_ids
    ]
    save(
        "codex.json",
        curated_notes
        + [
            localize_note(r, old_notes.get(r["id"], {}), resources)
            for r in result["notes"]
        ],
    )
    save("cubeItems.json", result["items"])
    save("../uniqueDrops.json", result["drops"])
    save("vowRules.json", result["vows"])
    curated = {r["id"]: r for r in load("cubeReference.json")}
    source = GUIDES / "cubeSource.json"
    previous = {r["id"]: r for r in load(source.name)} if source.exists() else {}
    for r in result["recipes"]:
        entry = curated.setdefault(r["id"], r.copy())
        for key in r:
            if key in ("op", "rules", "family", "recipe") or (
                key in previous.get(r["id"], {}) and r[key] != previous[r["id"]][key]
            ):
                entry[key] = r[key]
    save("cubeReference.json", [curated[r["id"]] for r in result["recipes"]])
    save("cubeSource.json", result["recipes"])


if __name__ == "__main__":
    if len(sys.argv) not in (2, 4):
        sys.exit("Usage: refresh_game_data.py DATA [EN_GAME_LOCRES RU_GAME_LOCRES]")
    refresh(Path(sys.argv[1]), tuple(GuideStrings(Path(p)) for p in sys.argv[2:]))
