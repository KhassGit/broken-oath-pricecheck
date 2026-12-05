"""Verify the five Windows release files without running or extracting a package."""

import argparse
import base64
import gzip
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

INSTALLER = "oath.tools-Setup.exe"
PORTABLE = "oath.tools-Windows-x64.zip"
BLOCKMAP = INSTALLER + ".blockmap"
SUMS = "SHA256SUMS.txt"
LATEST = "latest.yml"
PORTABLE_MANIFEST = "oath.tools/resources/app/package.json"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path, algorithm):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, algorithm).digest()


def verify_checksums(folder):
    expected = {
        f"{digest(folder / name, 'sha256').hex()}  {name}"
        for name in (INSTALLER, PORTABLE)
    }
    actual = (folder / SUMS).read_text(encoding="ascii").splitlines()
    require(
        len(actual) == len(expected) and set(actual) == expected, f"{SUMS} mismatch"
    )


def verify_updater(folder, version, size):
    # Check the documented electron-builder output shape, not arbitrary YAML.
    # Duplicated or extra destinations must not silently pass.
    latest = (folder / LATEST).read_text(encoding="utf-8")
    sha = base64.b64encode(digest(folder / INSTALLER, "sha512")).decode("ascii")

    def field(name, indentation=""):
        return re.findall(rf"^{indentation}{name}: ([^\r\n]+)$", latest, re.MULTILINE)

    require(
        field("version") == [version], f"{LATEST}: version does not match {version}"
    )
    require(field("path") == [INSTALLER], f"{LATEST}: unexpected installer path")
    require(
        field("url", "  - ") == [INSTALLER]
        and len(re.findall(r"^  - ", latest, re.MULTILINE)) == 1
        and len(re.findall(r"^files:\s*$", latest, re.MULTILINE)) == 1,
        f"{LATEST}: expected exactly one installer entry",
    )
    require(
        field("sha512") == [sha] and field("sha512", "    ") == [sha],
        f"{LATEST}: installer SHA512 mismatch",
    )
    require(field("size", "    ") == [str(size)], f"{LATEST}: installer size mismatch")


def verify_blockmap(folder, installer_size):
    with gzip.open(folder / BLOCKMAP, "rt", encoding="utf-8") as stream:
        data = json.load(stream)
    files = data.get("files")
    require(
        data.get("version") == "2" and isinstance(files, list) and len(files) == 1,
        f"{BLOCKMAP}: unexpected blockmap version or file count",
    )
    entry = files[0]
    sizes, checksums = entry.get("sizes"), entry.get("checksums")
    require(
        entry.get("offset") == 0
        and isinstance(sizes, list)
        and bool(sizes)
        and all(type(size) is int and size > 0 for size in sizes)
        and isinstance(checksums, list)
        and len(checksums) == len(sizes)
        and all(isinstance(item, str) and item for item in checksums),
        f"{BLOCKMAP}: invalid blockmap offsets, sizes or checksums",
    )
    require(
        sum(sizes) == installer_size,
        f"{BLOCKMAP}: blockmap size does not match installer",
    )
    return len(sizes)


def verify_release(folder, version):
    for name in (INSTALLER, PORTABLE, BLOCKMAP, SUMS, LATEST):
        asset = folder / name
        require(
            asset.is_file() and asset.stat().st_size > 0,
            f"Missing or empty file: {name}",
        )
    verify_checksums(folder)
    size = (folder / INSTALLER).stat().st_size
    verify_updater(folder, version, size)
    blocks = verify_blockmap(folder, size)
    with zipfile.ZipFile(folder / PORTABLE) as archive:
        entries = [
            item for item in archive.infolist() if item.filename == PORTABLE_MANIFEST
        ]
        require(
            len(entries) == 1 and entries[0].file_size <= 1024 * 1024,
            f"{PORTABLE}: invalid or duplicate application manifest",
        )
        manifest = json.loads(archive.read(entries[0]))
    require(
        manifest.get("version") == version,
        f"{PORTABLE}: version does not match {version}",
    )
    return blocks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "folder", type=Path, help="directory with the five release assets"
    )
    parser.add_argument(
        "--version", required=True, help="expected version from desktop/package.json"
    )
    args = parser.parse_args()
    try:
        blocks = verify_release(args.folder, args.version)
    except (
        OSError,
        ValueError,
        KeyError,
        TypeError,
        AttributeError,
        zipfile.BadZipFile,
    ) as exc:
        print(f"Windows release check failed: {exc}", file=sys.stderr)
        return 1
    print(
        f"Verified Windows release {args.version}: five assets, {blocks} installer blocks."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
