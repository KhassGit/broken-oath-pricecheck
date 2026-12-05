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
    search = (
        exact("search", lambda x, y: x > clear[0] and abs(y - clear[1]) < gap / 9)
        if clear
        else None
    )
    if search:
        form["search"] = ("Search", *search)
    return form


def same_text(actual, expected):
    return (
        re.sub(r"\s+", "", actual).casefold() == re.sub(r"\s+", "", expected).casefold()
    )


def _matches(key, actual, expected):
    if expected:
        return same_text(actual, expected)
    # OCR must see a known placeholder before we treat the field as empty.
    lowered = actual.strip().casefold()
    return lowered == "name or base" if key == "name" else lowered.startswith("mods,")


def fill_reviewed_form(values, read, click, replace):
    """Return whether text was confirmed and whether Search was activated."""
    requested = list(values)
    fields = read()
    if not any(value for _, value in requested) or any(
        key not in fields for key, _ in requested
    ):
        return False, False

    for key, value in requested:
        # The form can change after editing the preceding field.
        field = read().get(key)
        if not field:
            return False, False
        if not _matches(key, field[0], value) and (
            not click(field) or not replace(value)
        ):
            return False, False

    fields = read()
    if any(
        key not in fields or not _matches(key, fields[key][0], value)
        for key, value in requested
    ):
        return False, False
    return True, bool(fields.get("search") and click(fields["search"]))
