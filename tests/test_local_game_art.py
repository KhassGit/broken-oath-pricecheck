"""Game-art cache regression tests with synthetic input only."""

import importlib.util
import io
import struct
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

spec = importlib.util.spec_from_file_location(
    "local_game_art", Path(__file__).resolve().parents[1] / "scripts/local_game_art.py"
)
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)

ASSET = art.APPROVED["i_idol_ancestor"]
HASH = "f" * 64
CHUNK = "a" * 24


def texture():
    return (
        struct.pack("<IIII", 64, 64, 1, 7)
        + b"PF_BC7\0"
        + struct.pack("<III", 0, 7, 0)
        + b"\x40"
        + bytes(63 * 64 + 63)
    )


def listing(size, path=ASSET):
    return (
        f"Pack {CHUNK} {HASH} ExportBundleData {size} "
        f"../../../BrokenOath/Content/{path}\n"
    )


class IndexTest(unittest.TestCase):
    def test_decodes_inline_bc7_fixture(self):
        self.assertEqual(art.decode_texture(texture()).size, (64, 64))

    def test_selects_exact_cooked_path_not_old_icon(self):
        old = ASSET.replace("/Face3", "")
        result = art.indexed_art(listing(300, old) + listing(500))
        self.assertEqual(result[ASSET]["size"], "500")
        self.assertEqual(result[old]["size"], "300")

    def test_new_variant_cannot_silently_leave_old_art_in_place(self):
        unknown = ASSET.replace("/Face3/", "/Face4/")
        index = art.indexed_art(listing(500) + listing(520, unknown))
        with self.assertRaisesRegex(ValueError, "Unverified texture variant"):
            art.approved_row(index, "i_idol_ancestor")

    def test_rejects_conflicting_paths_and_unexpected_layout(self):
        with self.assertRaises(ValueError):
            art.indexed_art(listing(300) + listing(500))
        with self.assertRaises(ValueError):
            art.indexed_art("unrecognized output")
        with self.assertRaises(ValueError):
            art.decode_texture(texture()[:-1])
        with self.assertRaises(ValueError):
            art.decode_texture(texture() * 2)


class SyncTest(unittest.TestCase):
    def test_versioned_cache_never_published_when_game_changes_mid_read(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            game = root / "Broken Oath"
            paks = game / "BrokenOath/Content/Paks"
            paks.mkdir(parents=True)
            (paks / "BrokenOath-Windows.utoc").write_bytes(b"fixture")
            (paks / "BrokenOath-Windows.ucas").write_bytes(b"fixture")
            manifest = root / "steam.acf"
            manifest.write_text(
                '"installdir" "Broken Oath"\n"buildid" "1"\n"StateFlags" "4"\n',
                encoding="utf-8",
            )
            img_data = io.BytesIO()
            Image.new("RGBA", (64, 64), (12, 34, 56, 255)).save(img_data, format="PNG")
            fake_image = Image.open(io.BytesIO(img_data.getvalue()))
            cache = root / "cache"

            with (
                patch.object(art, "decode_texture", return_value=fake_image),
                patch.object(
                    art.subprocess,
                    "check_output",
                    side_effect=[listing(len(texture())), texture()],
                ),
            ):
                folder, count = art.sync(root / "retoc.exe", game, manifest, cache)
            self.assertEqual(count, 1)
            self.assertTrue(folder.name.startswith("1-"))
            self.assertTrue((folder / "manifest.json").is_file())
            self.assertEqual(len(list(folder.glob("*.webp"))), 1)

            def mutate(args, **kwargs):
                if "list" in args:
                    return listing(len(texture()))
                (paks / "BrokenOath-Windows.utoc").write_bytes(b"next patch")
                return texture()

            with (
                patch.object(art, "decode_texture", return_value=fake_image),
                patch.object(art.subprocess, "check_output", side_effect=mutate),
                self.assertRaisesRegex(ValueError, "changed"),
            ):
                art.sync(root / "retoc.exe", game, manifest, cache)
            self.assertEqual(list(cache.iterdir()), [folder])


class WatchTest(unittest.TestCase):
    def test_waits_until_steam_is_stable_then_refreshes_once_per_revision(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            game = root / "Broken Oath"
            paks = game / "BrokenOath/Content/Paks"
            paks.mkdir(parents=True)
            (paks / "BrokenOath-Windows.utoc").write_bytes(b"fixture")
            (paks / "BrokenOath-Windows.ucas").write_bytes(b"fixture")
            manifest = root / "steam.acf"
            watcher = art.ArtWatcher()

            def set_build(build, state):
                manifest.write_text(
                    f'"installdir" "Broken Oath"\n"buildid" "{build}"\n"StateFlags" "{state}"\n',
                    encoding="utf-8",
                )

            with patch.object(art, "sync", return_value=(root, 4)) as sync:

                def poll():
                    return watcher.poll(root / "retoc.exe", game, manifest, root)

                set_build(1, 4)
                self.assertIsNone(poll())
                set_build(2, 2)
                self.assertIsNone(poll())
                set_build(2, 4)
                self.assertIsNone(poll())
                self.assertEqual(poll(), (root, 4))
                self.assertIsNone(poll())
                sync.assert_called_once()
                set_build(3, 4)
                self.assertIsNone(poll())
                self.assertEqual(poll(), (root, 4))
                self.assertEqual(sync.call_count, 2)


if __name__ == "__main__":
    unittest.main()
