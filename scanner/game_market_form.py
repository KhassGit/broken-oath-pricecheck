"""Recognize only the current Settler Wagon Market Buy form from Windows OCR."""

import re


def _first(value):
    return value[0] if isinstance(value, list) else value


def _row(line):
    return (line["text"].strip(), _first(line["x"]), _first(line["y"]))


def _exactly_one(values):
    return values[0] if len(values) == 1 else None


def market_fields(lines):
    rows = [_row(line) for line in lines if line["x"] != [] and line["y"] != []]

    def exact(label, where=lambda _x, _y: True):
        return _exactly_one(
            [(x, y) for text, x, y in rows if text.casefold() == label and where(x, y)]
        )

    heading = exact("settler wagon")
    if not heading:
        return {}
    market = exact("market", lambda x, y: x > heading[0] and y > heading[1])
    buy = (
        exact(
            "buy",
            lambda x, y: (
                abs(x - heading[0]) < (market[0] - heading[0]) / 2 and y > market[1]
            ),
        )
        if market
        else None
    )
    if not buy:
        return {}
    rarity = exact("any rarity", lambda x, y: x < market[0] and y > buy[1])
    if not rarity:
        return {}
    origin, top = rarity
    level = exact(
        "max level", lambda x, y: abs(x - origin) < (market[0] - origin) / 8 and y > top
    )
    if not level:
        return {}
    gap = level[1] - top
    if not (0.9 < gap / (top - buy[1]) < 2.4):
        return {}
    near = lambda x, y: abs(x - origin) < (market[0] - origin) / 8
    if not (
        exact("min gold", lambda x, y: x > level[0] and abs(y - level[1]) < gap / 10)
        and exact(
            "save search", lambda x, y: near(x, y) and gap / 10 < y - level[1] < gap / 2
        )
    ):
        return {}

    def text_field(low, high):
        return _exactly_one(
            [(text, x, y) for text, x, y in rows if near(x, y) and low < y < high]
        )

    form = {}
    name = text_field(top - gap * 0.39, top - gap * 0.13)
    mods = text_field(level[1] - gap * 0.4, level[1] - gap * 0.10)
    if name:
        form["name"] = name
    if mods:
        form["mods"] = mods

    clear = exact("clear", lambda x, y: x > market[0] and abs(y - level[1]) < gap / 9)
    # Windows OCR consistently reads the stylized Search label as Seorch
    # at this scale. Accept it only in the independently anchored button row.
    search = _exactly_one(
        [
            (x, y)
            for text, x, y in rows
            if clear
            and text.casefold() in {"search", "seorch", "s e orch"}
            and gap / 4 < x - clear[0] < gap * 0.9
            and abs(y - clear[1]) < gap / 9
        ]
    )
    if search:
        form["search"] = ("Search", *search)
    return form


def same_text(actual, expected):
    return (
        re.sub(r"\s+", "", actual).casefold() == re.sub(r"\s+", "", expected).casefold()
    )


def _matches(key, actual, expected, *, written=False):
    if expected:
        if written and key == "mods":
            # The game font consistently renders an injected T1 as OCR "Tl".
            # Never trust this alias for pre-existing text or non-tier words.
            actual = re.sub(r"(?<= )Tl(?= *[,\s]*$| *,)", "T1", actual)
        return same_text(actual, expected)
    # OCR must see a known placeholder before we treat the field as empty.
    lowered = actual.strip().casefold()
    return lowered == "name or base" if key == "name" else lowered.startswith("mods,")


def fill_reviewed_form(values, read, click, replace, *, submit=True):
    """Return whether text was confirmed and whether Search was activated."""
    requested = list(values)
    fields = read()
    if not any(value for _, value in requested) or any(
        key not in fields for key, _ in requested
    ):
        return False, False

    written = set()
    for key, value in requested:
        field = fields.get(key)
        if not field:
            return False, False
        if not _matches(key, field[0], value):
            if not click(field) or not replace(value):
                return False, False
            written.add(key)
            # Re-anchor only after changing a field; it can move the Buy form.
            fields = read()
    if any(
        key not in fields
        or not _matches(key, fields[key][0], value, written=key in written)
        for key, value in requested
    ):
        return False, False
    return True, bool(submit and fields.get("search") and click(fields["search"]))
