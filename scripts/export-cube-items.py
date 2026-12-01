"""Export the offline cube workbook from the locally installed item tables."""

import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "scanner"))
from cube_workbook import workbook

data = workbook()
(root / "desktop/guides/cubeItems.json").write_text(
    json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
