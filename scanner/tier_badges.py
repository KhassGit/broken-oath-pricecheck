"""Read compact tier badges that Windows OCR omits from the full tooltip."""

import re
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


def read_badges(image, left, top, stop, recognize, pos):
    # Locate the T crossbar and stem. Work only in the right side of this card.
    x0 = max(0, int(left) + 150)
    y0 = max(0, int(top))
    right = min(image.width, int(left) + 440)
    bottom = min(image.height, int(stop))
    if right - x0 < 20 or bottom - y0 < 14:
        return []
    red = image.crop((x0, y0, right, bottom)).convert("RGB").getchannel("R")
    mask = red.point(lambda v: 1 if v > 130 else 0)
    rows = mask.tobytes()
    width = mask.width
    badges = []
    for y in range(1, mask.height - 16):
        row = rows[y * width : (y + 1) * width]
        for bar in re.finditer(rb"(?<!\x01)\x01{5,13}(?!\x01)", row):
            x = (bar.start() + bar.end() - 1) // 2
            size = bar.end() - bar.start()
            if not all(
                any(rows[(y + dy) * width + x - 1 : (y + dy) * width + x + 2])
                for dy in range(2, size + 1)
            ):
                continue
            if any(rows[(y - 1) * width + bar.start() : (y - 1) * width + bar.end()]):
                continue
            if not any(
                row_slice.count(1)
                for row_slice in (
                    rows[
                        (y + dy) * width + bar.end() + 1 : (y + dy) * width
                        + bar.end()
                        + size
                        + 4
                    ]
                    for dy in range(2, size + 1)
                )
            ):
                continue
            badges.append((bar.start(), y, size))
    if not badges:
        return []
    # Put short labels in text context so Windows OCR keeps even isolated T1/T3.
    font = ImageFont.truetype("arial.ttf", 42)
    result = []
    for offset in range(0, len(badges), 24):
        batch = badges[offset : offset + 24]
        for wide in (True, False):
            if not batch:
                break
            found = set()
            sheet = Image.new("L", (430, 88 * len(batch)), 255)
            draw = ImageDraw.Draw(sheet)
            for i, (x, y, size) in enumerate(batch):
                pad = round(size * 0.7) if wide else 2
                span = round(size * 2.6) if wide else size * 3
                tile = red.crop(
                    (x - pad, y - 2, x + span, y + size * 2 + (1 if wide else 2))
                )
                tile = ImageOps.invert(
                    tile.resize((69, 51)).point(lambda v: 255 if v > 140 else 0)
                )
                sheet.paste(tile, (126, i * 88 + 12))
                draw.text((40, i * 88 + 10), "Roll", font=font, fill=0)
                draw.text((203, i * 88 + 10), "modifier", font=font, fill=0)
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "tiers.png"
                sheet.save(path)
                for row in recognize(path):
                    match = re.search(r"\bT\s*([0-9IlO])\b", row["text"], re.IGNORECASE)
                    i = round((pos(row["y"]) - 22) / 88)
                    if match and 0 <= i < len(batch):
                        digit = (
                            match[1]
                            .upper()
                            .translate(str.maketrans({"I": "1", "L": "1", "O": "0"}))
                        )
                        result.append((y0 + batch[i][1], digit))
                        found.add(i)
            batch = [badge for i, badge in enumerate(batch) if i not in found]
    return result
