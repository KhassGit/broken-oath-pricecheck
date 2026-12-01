"""Export verified unique drop metadata from a Broken Oath Data directory."""

import json
import sys
from pathlib import Path


sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
from drop_sources import export


if __name__ == "__main__":
    output = Path(__file__).resolve().parents[1] / "desktop" / "uniqueDrops.json"
    output.write_text(
        json.dumps(export(Path(sys.argv[1])), indent=2) + "\n", encoding="utf8"
    )
