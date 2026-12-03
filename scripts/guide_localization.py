"""Read guide fields from an extracted Unreal v3 Game.locres string table."""

import struct
from pathlib import Path


class GuideStrings:
    def __init__(self, path: Path):
        data = path.read_bytes()
        if data[:17] != bytes.fromhex("0e147475674a03fc4a15909dc3377f1b03"):
            raise ValueError(f"Unsupported locres format in {path}")
        offset = struct.unpack_from("<q", data, 17)[0]
        self.keys = data[:offset]
        count = struct.unpack_from("<i", data, offset)[0]
        pos = offset + 4
        self.strings = []
        for _ in range(count):
            length = struct.unpack_from("<i", data, pos)[0]
            pos += 4
            size = length if length >= 0 else -2 * length
            encoding = "utf-8" if length >= 0 else "utf-16le"
            self.strings.append(data[pos : pos + size].decode(encoding).rstrip("\0"))
            pos += size + 4

    def field(self, row, field):
        key = f"Rows.{row}.{field}".encode() + b"\0"
        pos = self.keys.find(key)
        if pos < 4 or struct.unpack_from("<i", self.keys, pos - 4)[0] != len(key):
            return None
        index = struct.unpack_from("<i", self.keys, pos + len(key) + 4)[0]
        return self.strings[index] if 0 <= index < len(self.strings) else None


def localize_note(row, previous, resources=()):
    merged = {**previous, **row}
    if not row["id"].startswith("codex-"):
        return merged
    key = row["id"].removeprefix("codex-")

    def localized(field, english, old):
        if resources:
            source, russian = resources
            translation = russian.field(key, field)
            if (
                source.field(key, field) == english
                and translation
                and "|" not in translation
            ):
                return english + "|" + translation
            return english
        return old if old.partition("|")[0] == english else english

    heading, text = row["notes"][0]
    old_notes = previous.get("notes") or [["", ""]]
    merged["title"] = localized("Title", row["title"], previous.get("title", ""))
    merged["notes"] = [[heading, localized("Text", text, old_notes[0][1])]]
    return merged
