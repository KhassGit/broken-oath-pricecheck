"""Exclude the equipped-item comparison columns from the hovered tooltip's OCR."""

import re


def coordinate(row, axis):
    value = row[axis]
    return value[0] if isinstance(value, list) else value


def hovered_item_lines(lines):
    panels = []
    for row in lines:
        text = " ".join(re.findall(r"[a-z0-9]+", row["text"].lower()))
        if not (
            text.startswith("currently equipped")
            or re.fullmatch(r"(?:equipped )?ring [12il]", text)
        ):
            continue
        x, y = coordinate(row, "x"), coordinate(row, "y")
        # A footer can also say "Equipped · Ring 1". Only a header has an
        # item name and a rarity/base line immediately underneath it.
        nearby = [
            r
            for r in lines
            if -22 <= coordinate(r, "x") - x <= 32
            and 10 <= coordinate(r, "y") - y <= 105
        ]
        if not text.startswith("currently equipped") and not any(
            re.match(r"(Normal|Magic|Rare|Unique)\s+", r["text"], re.IGNORECASE)
            for r in nearby
        ):
            continue
        bottom = min(
            (
                coordinate(r, "y") + 20
                for r in lines
                if abs(coordinate(r, "x") - x) <= 35
                and coordinate(r, "y") > y + 90
                and re.match(
                    r"(?:Requires Level|Equipped\s*[·:])", r["text"], re.IGNORECASE
                )
            ),
            default=float("inf"),
        )
        panels.append((x, y, bottom))
    return [
        r
        for r in lines
        if not any(
            -30 <= coordinate(r, "x") - x < 295 and top <= coordinate(r, "y") <= bottom
            for x, top, bottom in panels
        )
    ]
