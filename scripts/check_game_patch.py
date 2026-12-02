"""Compare the installed game tables with the baseline for the last data review."""

import argparse
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "scripts" / "game-data-baseline.json"
sys.path.insert(0, str(ROOT / "scanner"))
from wiki_inputs import CODE_INPUTS, code_hashes

REVIEWED = ROOT / "desktop/guides/wikiReviewed.json"
AREAS = {
    "Catalog": "game catalogue and icons",
    "Gameplay": "skills, passives, monsters, flasks, combat and codex",
    "Items": "items, affixes, runes, jewels, crafting and price check",
    "Rifts": "bosses, sigils, drop sources, farm rewards and ladder",
    "Zones": "encounters, destinations and drop sources",
    "UI": "in-game guide, labels and keywords",
}


def snapshot(data):
    tables = {}
    for folder in AREAS:
        directory = data / folder
        if not directory.is_dir():
            raise SystemExit(f"Missing game data directory: {directory}")
        for path in directory.rglob("*.json"):
            tables[path.relative_to(data).as_posix()] = hashlib.sha256(
                path.read_bytes()
            ).hexdigest()
    if "Items/runes.json" not in tables:
        raise SystemExit("Missing Items/runes.json; verify your game installation.")
    return tables


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("data", type=Path, help="BrokenOath/Data directory")
    parser.add_argument("--record", action="store_true", help="record reviewed inputs")
    args = parser.parse_args()
    current = snapshot(args.data)
    hashes = code_hashes(args.data)
    if set(hashes) != set(CODE_INPUTS):
        raise SystemExit("Game executable or configuration package missing")
    old_hashes = json.loads(REVIEWED.read_bytes()) if REVIEWED.exists() else {}
    code_changed = hashes != old_hashes
    for key in hashes:
        if hashes[key] != old_hashes.get(key):
            print(f"changed {key} -> verify drop formulas and simulator rules")
    previous = json.loads(BASELINE.read_text()) if BASELINE.exists() else {}
    changed = sorted(
        k for k in current.keys() | previous if current.get(k) != previous.get(k)
    )
    for k in changed:
        status = (
            "added"
            if k not in previous
            else "removed"
            if k not in current
            else "changed"
        )
        print(f"{status:7} {k} -> {AREAS[k.split('/')[0]]}")
    if args.record:
        REVIEWED.write_text(json.dumps(hashes, indent=2) + "\n", encoding="utf-8")
        BASELINE.write_text(
            json.dumps(current, indent=2, sort_keys=True) + "\n", encoding="utf-8"
        )
    print(f"{len(current)} game tables; {len(changed)} differences.")
    return int(bool(changed or code_changed) and not args.record)


if __name__ == "__main__":
    raise SystemExit(main())
