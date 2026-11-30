"""Export verified unique drop metadata from a Broken Oath Data directory."""

import json
import sys
from pathlib import Path


def export(data):
    def rows(path, key):
        return json.loads((data / path).read_bytes())[key]

    items = {}
    for item in rows("Items/uniques.json", "uniques"):
        flags = [flag for flag in ("Primal", "Signature", "Chase") if item.get(flag)]
        items[item["Id"]] = {
            "weight": item["DropWeight"],
            "flags": flags,
            "sources": [],
        }
    for guardian in rows("Rifts/bosses.json", "guardians"):
        for uid in guardian.get("SignatureUniques", []):
            if uid in items:
                items[uid]["sources"].append(guardian["Name"])
    for entry in rows("Items/chase_sources113.json", "Sources"):
        source = entry.get("Boss", entry["Source"]).replace("_", " ").title()
        source = {"Rivenguardian": "Riven Guardian", "Rivenlord": "Riven Lord"}.get(
            source, source
        )
        if entry.get("MinRL"):
            source += f" · RL {entry['MinRL']}+"
        if entry.get("MinRivenTier"):
            source += f" · Riven T{entry['MinRivenTier']}+"
        if entry.get("OneIn"):
            source += f" · 1/{entry['OneIn']:,}"
        if entry["Unique"] in items:
            items[entry["Unique"]]["sources"].append(source)
    return items


if __name__ == "__main__":
    output = Path(__file__).resolve().parents[1] / "desktop" / "uniqueDrops.json"
    output.write_text(
        json.dumps(export(Path(sys.argv[1])), indent=2) + "\n", encoding="utf8"
    )
