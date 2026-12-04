"""Refresh the bundled game-backed Wiki and simulator inputs from one installation."""

import json
import re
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
        json.dumps(value, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )


def load(name):
    return json.loads((GUIDES / name).read_bytes())


def item_type_passives(nodes, bases):
    kinds = {base["kind"] for base in bases}
    result = {}
    for node in nodes:
        text = node.get("Text", "")
        tags = {tag for mod in node.get("Mods", []) for tag in mod["Tags"]}
        # Some weapon conditions list alternatives only in the player-facing text.
        for kind in sorted(kinds):
            label = re.sub(r"(?<!^)([A-Z])", r" \1", kind).replace(
                "One Hand", "One-Handed"
            )
            conditions = re.findall(
                r"(?:wielding|need|with) (?:a |an )?([A-Za-z-]+(?:, [A-Za-z-]+)*(?: or [A-Za-z-]+)?)",
                text,
                re.IGNORECASE,
            )
            wording = " / ".join(conditions)
            if {kind, "Wielding" + kind, "Holding" + kind} & tags or re.search(
                rf"\b{re.escape(label)}\b", wording, re.IGNORECASE
            ):
                details = []
                for mod in node.get("Mods", []):
                    if {kind, "Wielding" + kind, "Holding" + kind}.intersection(
                        mod["Tags"]
                    ):
                        details.append(
                            f"{mod['Stat']} В· {mod['Mode']} {mod['Value']} В· "
                            + ", ".join(mod["Tags"])
                        )
                row = {
                    "name": node["Name"],
                    "region": node["Region"],
                    "effect": text or "; ".join(details),
                }
                rows = result.setdefault(kind, [])
                if row not in rows:
                    rows.append(row)
    return result


def refresh_passives(data):
    tree = json.loads((data / "Gameplay/passive_tree.json").read_bytes())
    save(
        "itemTypePassives.json",
        item_type_passives(tree["nodes"], load("cubeItems.json")["bases"]),
    )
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
    game_bases = json.loads((data / "Items/item_bases.json").read_bytes())["bases"]
    idol_cells = {
        b["Id"]: b["Width"] * b["Height"] for b in game_bases if b["Slot"] == "Idol"
    }
    for base in index["bases"]:
        if base["id"] in idol_cells:
            base["cells"] = idol_cells[base["id"]]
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
