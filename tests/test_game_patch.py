"""Acceptance verifies file identity but does not touch formula evidence."""

import contextlib
import io
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from check_game_patch import check
from wiki_inputs import CODE_INPUTS, INPUT_AREAS


class PatchAcceptanceTest(unittest.TestCase):
    def test_recorded_patch_rejects_new_changes_to_tables_or_runtime(self):
        with (
            tempfile.TemporaryDirectory() as folder,
            contextlib.redirect_stdout(io.StringIO()),
        ):
            root = Path(folder)
            data = root / "Data"
            for area in INPUT_AREAS:
                (data / area).mkdir(parents=True)
            runes = data / "Items/runes.json"
            runes.write_bytes(b'{"v":1}')
            for name in CODE_INPUTS:
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(b"first")
            manifest = root / "accepted-inputs.json"
            formulas = root / "formula-review.json"
            formulas.write_bytes(b'{"dropFormulaInputDigests":[]}')
            self.assertEqual(check(data, manifest, record=True), 0)
            self.assertEqual(check(data, manifest), 0)
            self.assertEqual(formulas.read_bytes(), b'{"dropFormulaInputDigests":[]}')
            runes.write_bytes(b'{"v":2}')
            self.assertEqual(check(data, manifest), 1)
            runes.write_bytes(b'{"v":1}')
            (root / CODE_INPUTS[0]).write_bytes(b"other")
            self.assertEqual(check(data, manifest), 1)
            (root / CODE_INPUTS[0]).write_bytes(b"first")
            (data / "UI/new.json").write_bytes(b"{}")
            self.assertEqual(check(data, manifest), 1)
