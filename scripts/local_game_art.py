"""Prepare verified game textures locally; never ship or upload the output."""

import argparse
import hashlib
import io
import json
import os
import re
import struct
import subprocess
import time
from pathlib import Path
from tempfile import NamedTemporaryFile

from PIL import Image

# Packed paths are not interchangeable. This one matches the current inventory
# tooltip; the texture with the same name outside Face3 is the old artwork.
APPROVED = {
    "i_idol_ancestor": "BrokenOath/UI/ItemIcons/Face3/T_ICN_idol_ancestor.uasset",
}
KNOWN_VARIANTS = {
    "i_idol_ancestor": frozenset(
        {
            APPROVED["i_idol_ancestor"],
            "BrokenOath/UI/ItemIcons/T_ICN_idol_ancestor.uasset",
        }
    ),
}
ART_ROW = re.compile(
    r"^\S+\s+(?P<chunk>[0-9a-f]{24})\s+(?P<hash>[0-9a-f]{64})"
    r"\s+ExportBundleData\s+(?P<size>\d+)\s+(?:\.\./){3}"
    r"BrokenOath/Content/(?P<path>BrokenOath/UI/[^ \r\n]+\.uasset)$"
)


def indexed_art(listing):
    result = {}
    for line in listing.splitlines():
        match = ART_ROW.fullmatch(line)
        if not match:
            continue
        row = match.groupdict()
        if row["path"] in result:
            raise ValueError(f"Duplicate cooked asset: {row['path']}")
        result[row.pop("path")] = row
    if not result:
        raise ValueError("No compatible cooked UI asset index found.")
    return result


def approved_row(index, id_):
    path = APPROVED[id_]
    filename = path.rsplit("/", 1)[-1]
    variants = {name for name in index if name.rsplit("/", 1)[-1] == filename}
    if variants - KNOWN_VARIANTS[id_]:
        raise ValueError(f"Unverified texture variant for {id_}; keeping the fallback.")
    if path not in index:
        raise ValueError(f"Verified asset not present: {path}")
    return path, index[path]


def decode_texture(chunk):
    """Decode a single inline square BC7 slice; reject changed layouts."""
    valid = []
    for match in re.finditer(rb"PF_BC7\x00", chunk):
        start = match.start()
        if start < 16 or len(chunk) < start + 19:
            continue
        width, height, layers, size = struct.unpack_from("<IIII", chunk, start - 16)
        first, count, index = struct.unpack_from("<III", chunk, match.end())
        if (
            width == height
            and width in (64, 128, 256, 512)
            and (layers, size, first, index) == (1, 7, 0, 0)
            and count == width.bit_length()
            and len(chunk) >= start + 19 + width * height
        ):
            valid.append((start + 19, width))
    if len(valid) != 1:
        raise ValueError("Unsupported or ambiguous cooked BC7 texture layout.")
    start, width = valid[0]
    image = Image.frombytes(
        "RGBA", (width, width), chunk[start : start + width * width], "bcn", (7, "BC7")
    )
    if not image.getbbox():
        raise ValueError("Cooked texture has no visible pixels.")
    return image


def installed_build(game, manifest):
    fields = {}
    for key in ("installdir", "buildid", "StateFlags"):
        matches = re.findall(
            rf'^\s*"{key}"\s+"([^"]+)"\s*$', manifest.read_text("utf-8"), re.MULTILINE
        )
        if len(matches) != 1:
            raise ValueError(f"Steam manifest does not identify one {key}.")
        fields[key] = matches[0]
    if (
        fields["installdir"].casefold() != game.name.casefold()
        or fields["StateFlags"] != "4"
        or not re.fullmatch(r"[1-9]\d{0,14}", fields["buildid"])
    ):
        raise ValueError(
            "Steam game is updating, incomplete, or does not match manifest."
        )
    return fields["buildid"]


def write_atomic(path, data):
    with NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        name = Path(tmp.name)
        tmp.write(data)
    try:
        name.replace(path)
    finally:
        name.unlink(missing_ok=True)


def sync(retoc, game, manifest, cache):
    paks = game / "BrokenOath/Content/Paks"

    def revision():
        toc = paks / "BrokenOath-Windows.utoc"
        container = toc.with_suffix(".ucas")
        stat = container.stat()
        return (
            installed_build(game, manifest),
            hashlib.sha256(toc.read_bytes()).hexdigest(),
            stat.st_size,
            stat.st_mtime_ns,
        )

    stamp = revision()
    build, toc_hash, container_size, container_mtime = stamp
    folder = cache / f"{build}-{toc_hash[:16]}"
    index = indexed_art(
        subprocess.check_output(
            [retoc, "list", "--hash", "--size", "--path", paks],
            encoding="utf-8",
            timeout=30,
        )
    )
    exports = {}
    entries = {}
    for id_ in APPROVED:
        path, row = approved_row(index, id_)
        if not 0 < int(row["size"]) <= 2 * 1024 * 1024:
            raise ValueError(f"Cooked export exceeds icon bounds: {path}")
        chunk = subprocess.check_output([retoc, "get", paks, row["chunk"]], timeout=20)
        if len(chunk) != int(row["size"]):
            raise ValueError(f"Cooked asset has unexpected size: {path}")
        result = io.BytesIO()
        decode_texture(chunk).save(result, format="WEBP", lossless=True, exact=True)
        data = result.getvalue()
        output_hash = hashlib.sha256(data).hexdigest()
        filename = f"{id_}-{output_hash[:16]}.webp"
        exports[filename] = data
        entries[id_] = {
            "path": path,
            "sourceHash": row["hash"],
            "sha256": output_hash,
            "file": filename,
        }
    if revision() != stamp:
        raise ValueError("Steam installation changed while artwork was reading.")
    folder.mkdir(parents=True, exist_ok=True)
    for name, data in exports.items():
        path = folder / name
        if not path.is_file() or path.read_bytes() != data:
            write_atomic(path, data)
    report = {
        "steamBuild": build,
        "tocSha256": toc_hash,
        "containerBytes": str(container_size),
        "containerUpdatedNs": str(container_mtime),
        "icons": entries,
        "uiRevisions": {name: row["hash"] for name, row in sorted(index.items())},
    }
    write_atomic(folder / "manifest.json", json.dumps(report, indent=2).encode("utf-8"))
    return folder, len(index)


class ArtWatcher:
    """Refresh after observing the same completed installation twice."""

    def __init__(self):
        self.observed = None
        self.completed = None

    def poll(self, retoc, game, manifest, cache):
        try:
            stamp = (
                installed_build(game, manifest),
                tuple(
                    (st.st_size, st.st_mtime_ns, st.st_ctime_ns)
                    for st in (
                        manifest.stat(),
                        (
                            game / "BrokenOath/Content/Paks/BrokenOath-Windows.utoc"
                        ).stat(),
                        (
                            game / "BrokenOath/Content/Paks/BrokenOath-Windows.ucas"
                        ).stat(),
                    )
                ),
            )
        except (OSError, ValueError):
            self.observed = None
            return None
        if stamp == self.completed:
            return None
        if stamp != self.observed:
            self.observed = stamp
            return None
        try:
            refreshed = sync(retoc, game, manifest, cache)
        except (OSError, ValueError, subprocess.SubprocessError) as error:
            # One failed attempt for that revision; fallback remains until the
            # installation changes again or the owner restarts this watcher.
            print(f"Local game art not refreshed: {error}", flush=True)
            self.completed = stamp
            return None
        self.completed = stamp
        return refreshed


def watch(retoc, game, manifest, cache):
    watcher = ArtWatcher()
    print(
        "Watching this Steam installation every 30 seconds. Ctrl+C to stop.", flush=True
    )
    try:
        while True:
            result = watcher.poll(retoc, game, manifest, cache)
            if result is not None:
                folder, count = result
                print(
                    f"Local artwork cache ready: {folder} ({count} packaged UI textures/assets).",
                    flush=True,
                )
            time.sleep(30)
    except KeyboardInterrupt:
        return


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--retoc", required=True, type=Path)
    parser.add_argument("--game", required=True, type=Path)
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument(
        "--watch",
        action="store_true",
        help="refresh after a completed local Steam update",
    )
    args = parser.parse_args()
    cache = Path(os.environ["LOCALAPPDATA"]) / "oath.tools" / "game-art"
    try:
        retoc = args.retoc.resolve(strict=True)
        game = args.game.resolve(strict=True)
        manifest = args.manifest.resolve(strict=True)
        if args.watch:
            watch(retoc, game, manifest, cache)
            return
        folder, count = sync(retoc, game, manifest, cache)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        parser.exit(1, f"Local game art not refreshed: {error}\n")
    print(f"Local artwork cache ready: {folder} ({count} packaged UI textures/assets).")


if __name__ == "__main__":
    main()
