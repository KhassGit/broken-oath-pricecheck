import base64
import gzip
import hashlib
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from check_windows_release import (
    BLOCKMAP,
    INSTALLER,
    LATEST,
    PORTABLE,
    PORTABLE_MANIFEST,
    SUMS,
    verify_release,
)


class WindowsReleaseTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.folder = Path(directory.name)
        self.installer = b"example installer bytes"
        (self.folder / INSTALLER).write_bytes(self.installer)
        self.write_portable("1.2.3")
        sha = base64.b64encode(hashlib.sha512(self.installer).digest()).decode("ascii")
        self.latest = f"""version: 1.2.3
files:
  - url: {INSTALLER}
    sha512: {sha}
    size: {len(self.installer)}
path: {INSTALLER}
sha512: {sha}
releaseDate: '2026-01-01T10:00:00Z'
"""
        self.write_latest(self.latest)
        self.write_blockmap(len(self.installer))

    def write_portable(self, version):
        with zipfile.ZipFile(self.folder / PORTABLE, "w") as archive:
            archive.writestr(PORTABLE_MANIFEST, json.dumps({"version": version}))
        (self.folder / SUMS).write_text(
            "".join(
                f"{hashlib.sha256((self.folder / name).read_bytes()).hexdigest()}  {name}\n"
                for name in (PORTABLE, INSTALLER)
            ),
            encoding="ascii",
        )

    def write_latest(self, value):
        (self.folder / LATEST).write_text(value, encoding="utf-8")

    def write_blockmap(self, size, offset=0):
        with gzip.open(self.folder / BLOCKMAP, "wt", encoding="utf-8") as stream:
            json.dump(
                {
                    "version": "2",
                    "files": [
                        {"offset": offset, "sizes": [size], "checksums": ["hash"]}
                    ],
                },
                stream,
            )

    def test_valid_release(self):
        self.assertEqual(verify_release(self.folder, "1.2.3"), 1)

    def test_bad_updater_file_record_even_with_good_top_level_hash(self):
        self.write_latest(self.latest.replace("    sha512:", "    sha512: wrong", 1))
        with self.assertRaisesRegex(ValueError, "SHA512"):
            verify_release(self.folder, "1.2.3")

    def test_wrong_installer_size_and_extra_destination(self):
        self.write_latest(
            self.latest.replace(f"size: {len(self.installer)}", "size: 1")
        )
        with self.assertRaisesRegex(ValueError, "installer size"):
            verify_release(self.folder, "1.2.3")
        self.write_latest(self.latest.replace("path:", "  - url: other.exe\npath:"))
        with self.assertRaisesRegex(ValueError, "exactly one"):
            verify_release(self.folder, "1.2.3")

    def test_bad_blockmap_total_and_offset(self):
        self.write_blockmap(len(self.installer) - 1)
        with self.assertRaisesRegex(ValueError, "blockmap size"):
            verify_release(self.folder, "1.2.3")
        self.write_blockmap(len(self.installer), offset=1)
        with self.assertRaisesRegex(ValueError, "blockmap offsets"):
            verify_release(self.folder, "1.2.3")

    def test_bad_portable_version_and_asset_checksum(self):
        self.write_portable("1.2.2")
        with self.assertRaisesRegex(ValueError, "version"):
            verify_release(self.folder, "1.2.3")
        (self.folder / INSTALLER).write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError, SUMS):
            verify_release(self.folder, "1.2.3")


if __name__ == "__main__":
    unittest.main()
