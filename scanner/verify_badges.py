"""Verify numbered affix rows against a second, enlarged reading of the tooltip."""

import re
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image


def verify_badges(image, left, stop, marks, body, read, parse, pos, valid):
    badges = []
    for y, tier in sorted(set(marks)):
        if badges and abs(y - badges[-1][0]) <= 6:
            continue
        badges.append((y, tier))
    if not badges:
        return [], []
    # OCR one sheet for all rows, with whitespace separating different affixes.
    tiles = []
    first_x = max(0, int(left) - 2)
    for i, (y, tier) in enumerate(badges):
        bottom = badges[i + 1][0] - 4 if i + 1 < len(badges) else stop
        top = max(0, int(y) - 5)
        height = max(1, min(int(bottom) - top, 90, image.height - top))
        tile = image.crop((first_x, top, min(image.width, first_x + 395), top + height))
        tiles.append(
            tile.resize((tile.width * 3, tile.height * 3))
            .getchannel("R")
            .point(lambda v: 255 if v > 155 else 0)
        )
    offsets = []
    sheet = Image.new(
        "L", (max(t.width for t in tiles), sum(t.height + 38 for t in tiles)), 0
    )
    offset = 0
    for tile in tiles:
        sheet.paste(tile, (0, offset))
        offsets.append(offset)
        offset += tile.height + 38
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "affix-rows.png"
        sheet.save(path)
        reading = read(path)
    recovered = []
    warnings = []
    for i, (y, tier) in enumerate(badges):
        start = offsets[i]
        second = " ".join(
            r["text"]
            for r in reading
            if start <= pos(r["y"]) < start + tiles[i].height and pos(r["x"]) < 180
        )
        end = badges[i + 1][0] - 8 if i + 1 < len(badges) else stop
        first = " ".join(text for line_y, text in body if y - 8 <= line_y < end)
        first, second = (
            re.sub(r"\bT[0-9]\b(?:\s*\[[^]]*\])?", "", text).strip()
            for text in (first, second)
        )
        a, b = parse(first), parse(second)
        reliable = a.keys() & b.keys()
        if any(a[k] == b[k] for k in reliable):
            continue
        candidates = [
            (text, matches)
            for text, matches in ((first, a), (second, b))
            if any(valid(k, v, tier) for k, v in matches.items())
        ]
        if len(candidates) == 1:
            recovered.append(candidates[0][0].split(" T" + tier)[0] + " T" + tier)
        else:
            warnings.append({"row": i + 1, "tier": "T" + tier, "text": first or second})
    return recovered, warnings
