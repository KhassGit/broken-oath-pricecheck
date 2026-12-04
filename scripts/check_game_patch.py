"""Compare installed game inputs without certifying any gameplay formula."""

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "scripts" / "game-data-baseline.json"
sys.path.insert(0, str(ROOT / "scanner"))
from wiki_inputs import INPUT_AREAS, input_snapshot


def check(data, baseline, record=False):
    current = input_snapshot(data)
    if record:
        baseline.write_text(
            json.dumps(current, indent=2, sort_keys=True) + "\n", encoding="utf-8"
        )
        print("Recorded game inputs only. No formula review was recorded.")
        return 0
    previous = json.loads(baseline.read_bytes())
    for group in ("runtime", "tables"):
        old = previous.get(group, {})
        new = current[group]
        for key in sorted(old.keys() | new.keys()):
            if old.get(key) == new.get(key):
                continue
            status = (
                "added"
                if key not in old
                else "removed"
                if key not in new
                else "changed"
            )
            area = (
                INPUT_AREAS[key.split("/")[0]] if group == "tables" else "game runtime"
            )
            print(f"{status:7} {key} -> {area}")
    if current != previous:
        print("Game inputs changed. Review them before recording a new input baseline.")
        return 1
    print(
        f"Accepted game inputs: {len(current['tables'])} tables and {len(current['runtime'])} runtime files."
    )
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("data", type=Path, help="BrokenOath/Data directory")
    parser.add_argument(
        "--record-inputs", action="store_true", help="record reviewed input files only"
    )
    args = parser.parse_args()
    try:
        return check(args.data, BASELINE, args.record_inputs)
    except (OSError, ValueError) as error:
        raise SystemExit(str(error)) from error


if __name__ == "__main__":
    raise SystemExit(main())
