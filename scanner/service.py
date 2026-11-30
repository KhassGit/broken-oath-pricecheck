"""Local IPC for the Electron overlay. stdout contains JSON messages only."""

import json
import sys
import re
import queue
import threading
import pathlib
import tempfile
import time
import collections
import ctypes
from ctypes import wintypes
from PIL import ImageGrab
import pricecheck as p
from comparison_cards import hovered_item_lines
from catalog import (
    render_mod,
    search_template,
    display_number,
    BASE_TAGS,
    BASE_HINTS,
    BASE_FILTERS,
    AFFIX_DEFS,
    BASE_IMPLICITS,
)

queue_in = queue.Queue()
stop = threading.Event()
market = p.read_cache()
last_check = 0
current = None


def emit(kind, **data):
    print(
        json.dumps(dict(kind=kind, **data), ensure_ascii=True, separators=(",", ":")),
        flush=True,
    )


def mod_text(uid, mid, values):
    template = p.label(uid, mid)
    if not template:
        return "Modifier description unavailable"
    text = render_mod(template, *values)
    return text if text != mid else f"{mid} · {values[0]}"


def affix_rank(mid, tier):
    if mid.startswith("riven95_"):
        return 0
    if not mid.startswith("unique:") and isinstance(tier, int) and tier >= 0:
        return tier + 1
    return None


def listing_ranks(row):
    if len(row) < 10:
        return {}
    return {
        mid: rank
        for mid, _, _, tier in row[9][2]
        if (rank := affix_rank(mid, tier)) is not None
    }


def listing_card(row):
    listing_id, title, affixes = row[9]
    mods = []
    for mid, v, v2, tier in affixes:
        number = affix_rank(mid, tier)
        mods.append(
            {
                "text": mod_text(row[1], mid, [v, v2]),
                "rank": f"T{number}" if number is not None else "",
            }
        )
    return dict(
        id=listing_id,
        title=title,
        mods=mods,
        prices=row[4],
        seller=row[5],
        level=row[6],
        count=row[7],
    )


def listing_details(selection):
    identity = [selection[k] for k in ("base", "uid", "rarity")]
    listings = []
    for row in market[1]:
        if row[:3] != identity or len(row) < 10:
            continue
        listings.append(listing_card(row))
    emit(
        "market-lots",
        identity=identity,
        listings=listings,
        date=market[0],
        ready=bool(market[0]) and all(len(row) >= 10 for row in market[1]),
    )


def appraise(selection):
    import statistics

    result = []
    for item in selection["items"][:100]:
        base = str(item.get("base", "")).lower()
        uid = str(item.get("unique") or "").lower()
        affixes = item.get("affixes", [])
        target = {a["id"].lower(): a for a in affixes}
        mods = [
            mod_text(uid, a["id"].lower(), [a.get("value", 0), a.get("value2", 0)])
            for a in affixes
        ]
        prices = []
        offers = []
        for row in market[1]:
            if (
                row[0] != base
                or row[2] != item.get("rarity")
                or not row[4]
                or len(row) < 10
            ):
                continue
            listing_id, title, rolls = row[9]
            actual = {mid: (v, v2, tier) for mid, v, v2, tier in rolls}
            same_variant = row[1] == uid
            # Unique line numbers are local to their unique definition.
            shared = [
                mid
                for mid in target
                if mid in actual and (same_variant or not mid.startswith("unique:"))
            ]
            near = sum(
                isinstance(actual[mid][2], int)
                and isinstance(target[mid].get("tier"), int)
                and abs(actual[mid][2] - target[mid]["tier"]) <= 1
                for mid in shared
            )
            strict = same_variant and (
                bool(uid)
                or (bool(target) and set(actual) == set(target) and near == len(target))
            )
            convertible = row[4].keys() <= {"gloomsilver", "rivenstone"}
            cost = (
                (row[4].get("gloomsilver", 0) + 60 * row[4].get("rivenstone", 0))
                / row[7]
                if convertible
                else None
            )
            if strict and convertible:
                prices.append(cost)
            rank = (
                not strict,
                not same_variant,
                -len(shared),
                -near,
                len(actual) - len(shared),
                cost if convertible else float("inf"),
                str(listing_id),
            )
            offers.append((rank, row, shared, strict))
        # Use every equally close priced offer, avoiding a bias toward the cheapest displayed rows.
        candidates = [rank for rank, _, _, _ in offers if rank[-2] != float("inf")]
        best = min(candidates)[:-2] if candidates and not prices else None
        closest = [rank[-2] for rank in candidates if rank[:-2] == best]
        comparable = []
        for _, row, shared, strict in sorted(offers, key=lambda entry: entry[0])[:12]:
            listing_id, title, rolls = row[9]
            compared = {mid: (v, v2, tier) for mid, v, v2, tier in rolls}
            comparable.append(
                dict(
                    id=listing_id,
                    title=title or p.BASE.get(base, base),
                    seller=row[5],
                    prices={c: n / row[7] for c, n in row[4].items()},
                    strict=strict,
                    variant=row[1],
                    matches=[
                        dict(index=i, text=mod_text(row[1], mid, compared[mid][:2]))
                        for i, mid in enumerate(target)
                        if mid in shared
                    ],
                )
            )
        result.append(
            dict(
                mods=mods,
                n=len(prices),
                price=statistics.median(prices) if prices else None,
                approx=statistics.median(closest) if closest else None,
                approxN=len(closest),
                baseOnly=bool(best and best[2] == 0),
                offers=comparable,
                available=len(offers),
            )
        )
    emit("appraisal", hero=selection["hero"], items=result, date=market[0])


def exchange_rates(rows):
    from statistics import median
    from collections import defaultdict

    silver = "gloomsilver"
    direct = defaultdict(list)
    basket = defaultdict(lambda: defaultdict(lambda: defaultdict(list)))
    usage = defaultdict(int)
    currencies = set()
    for base, _, _, _, prices, seller, _, count, *_ in rows:
        currencies.update(prices)
        for currency in prices:
            usage[currency] += 1
        if len(prices) != 1 or count <= 0:
            continue
        coin, amount = next(iter(prices.items()))
        if amount <= 0:
            continue
        price = amount / count
        if base.startswith("matpack_"):
            resource = base.removeprefix("matpack_")
            currencies.add(resource)
            if coin == silver and resource != silver:
                direct[resource, "buy"].append((price, seller))
            if resource == silver and coin != silver:
                direct[coin, "sell"].append((1 / price, seller))
        if base.startswith(("matpack_", "rune_", "jewel_")):
            basket[base][coin][seller].append(price)
    result = {}
    for coin in currencies - {silver}:
        ratios = []
        for base, book in basket.items():
            if base in ("matpack_" + silver, "matpack_" + coin):
                continue
            a, b = book.get(silver, {}), book.get(coin, {})
            if min(len(a), len(b)) >= 3:
                ratios.append(
                    median(median(v) for v in a.values())
                    / median(median(v) for v in b.values())
                )
        data = {"estimate": median(ratios) if ratios else None, "items": len(ratios)}
        for side, best in [("buy", min), ("sell", max)]:
            offers = direct[coin, side]
            data[side] = best(v for v, _ in offers) if offers else None
            data[side + "N"] = len(offers)
            data[side + "Sellers"] = len({seller for _, seller in offers})
        # A two-sided spread is preferable when several sellers quote both sides.
        rate, source = None, None
        if (
            data["buySellers"] >= 2
            and data["sellSellers"] >= 2
            and data["sell"] <= data["buy"] <= 2 * data["sell"]
        ):
            rate, source = (data["buy"] * data["sell"]) ** 0.5, "spread"
        elif data["items"] >= 3:
            rate, source = data["estimate"], "basket"
        else:
            for side in ("buy", "sell"):
                if data[side + "Sellers"] >= 3:
                    quotes = defaultdict(list)
                    for value, seller in direct[coin, side]:
                        quotes[seller].append(value)
                    rate, source = median(median(v) for v in quotes.values()), side
                    break
        data.update(rate=rate, source=source, usage=usage[coin])
        result[coin] = data
    return result


def load_catalog():
    for base, uid, *_ in market[1]:
        p.BASE.setdefault(base, base.replace("_", " "))
        if uid:
            p.UNIQUE.setdefault(uid, [uid.replace("_", " "), base, []])
    samples = {}
    for row in market[1]:
        base, uid, rarity, affixes, prices, _, level, count = row[:8]
        if not prices:
            continue
        if prices.keys() <= {"gloomsilver", "rivenstone"}:
            coin = "gloomsilver"
            price = (prices.get(coin, 0) + 60 * prices.get("rivenstone", 0)) / count
        elif len(prices) == 1:
            coin, amount = next(iter(prices.items()))
            price = amount / count
        else:
            continue
        key = "|".join((base, uid, rarity, coin))
        if key in samples and samples[key]["price"] <= price:
            continue
        mods = []
        for mid, values in affixes.items():
            mods.append(mod_text(uid, mid, values))
        samples[key] = {"level": level, "mods": mods, "price": price}
    tier_defs = {}
    for mid, affix in AFFIX_DEFS.items():
        ordinary = AFFIX_DEFS.get(mid.removeprefix("riven95_"), affix)
        tier_defs[mid] = [
            ordinary.get("BaseTags", []),
            ordinary.get("ExcludeTags", []),
            [
                [tier["Min"], tier["Max"]]
                for tier in affix.get("Tiers", [])
                if "Min" in tier and "Max" in tier
            ],
        ]
    emit(
        "catalog",
        tierDefs=tier_defs,
        baseTags={k: sorted(v) for k, v in BASE_TAGS.items()},
        uniqueMods={
            uid: [search_template(line) for line in value[2] if line]
            for uid, value in p.UNIQUE.items()
            if len(value) > 2
        },
        baseHints=BASE_HINTS,
        baseFilters=BASE_FILTERS,
        exchange=exchange_rates(market[1]),
        samples=samples,
        implicits=BASE_IMPLICITS,
        bases=p.BASE,
        uniques={k: v[:2] for k, v in p.UNIQUE.items()},
        primalUniques=sorted(p.PRIMAL_UNIQUES),
        date=market[0],
        count=len(market[1]),
        capped=market[2],
    )


def tier_ranges(base, ids, values, ilvl, mark):
    if isinstance(mark, tuple):
        mark, observed = mark
        if observed:
            return [mark, observed]
    tags = BASE_TAGS.get(base, set())
    possible = set()
    for mid in ids:
        affix = AFFIX_DEFS.get(mid, {})
        ordinary = AFFIX_DEFS.get(mid.removeprefix("riven95_"), {})
        required = set(ordinary.get("BaseTags", []))
        if (
            not ordinary
            or (required and not required & tags)
            or set(ordinary.get("ExcludeTags", [])) & tags
        ):
            continue
        for rank, tier in enumerate(affix.get("Tiers", []), 1):
            number = "T0" if mid.startswith("riven95_") else f"T{rank}"
            if mark and number != mark:
                continue
            if ilvl and tier.get("ILvl", 0) > ilvl and not mark:
                continue
            ranges = [(tier["Min"], tier["Max"])]
            if "Min2" in tier:
                ranges.append((tier["Min2"], tier["Max2"]))
            if not mark and (
                len(ranges) != len(values)
                or not all(lo <= float(v) <= hi for v, (lo, hi) in zip(values, ranges))
            ):
                continue
            possible.add(
                (
                    number,
                    " / ".join(
                        f"{display_number(lo)}–{display_number(hi)}"
                        for lo, hi in ranges
                    ),
                )
            )
    if len(possible) == 1:
        number, limits = possible.pop()
        return [mark or "≈" + number, limits]
    return [mark, ""] if mark else None


def item(
    base, uid, rarity, title, lines, implicits, source, ilvl=None, background=False
):
    global current
    current = (base, uid, rarity, title, lines, implicits, source, ilvl)
    rows = [r for r in market[1] if not base or base == r[0] or (uid and uid == r[1])]
    catalog = collections.defaultdict(set)

    def add(mid, name):
        if name:
            catalog[search_template(name)].add(mid)

    for mid, name in p.LABEL.items():
        add(mid, name)
    if uid in p.UNIQUE:
        for i, name in enumerate(p.UNIQUE[uid][2]):
            add(f"{uid}/unique:{i}", name)
    marks = {}
    defences = BASE_FILTERS.get(base, ["", []])[1]
    defence_names = {
        "EnergyShield": "Energy Shield",
        "Evasion": "Evasion Rating",
        "Armour": "Armour",
    }
    local_labels = {}
    for defence in defences:
        text = "X% increased " + defence_names[defence]
        local_labels[text] = {"defence_inc", "riven95_defence_inc"}
    # Local defence rolls use the base's stat name on the tooltip and a shared ID in listings.
    rolls = p.detected_rolls(lines, catalog.keys() | local_labels.keys(), marks)
    for name in rolls.keys() & local_labels.keys():
        catalog[name].update(local_labels[name])
    # Prefer the longest matching template ("Slam Skills have..." over generic area).
    for name in list(rolls):
        if any(
            name.lower() in other.lower() and rolls[name] == v
            for other, v in rolls.items()
            if other != name
        ):
            del rolls[name]
    groups = collections.defaultdict(set)
    scoped_rows = []
    for row in rows:
        affixes = {}
        for mid, values in row[3].items():
            key = f"{row[1]}/{mid}" if mid.startswith("unique:") else mid
            name = search_template(p.label(row[1], mid))
            if name:
                groups[name].add(key)
            affixes[key] = values
        scoped_rows.append(
            [
                *row[:3],
                affixes,
                *row[4:9],
                row[9] if len(row) > 9 else None,
                listing_ranks(row),
            ]
        )
    for name, ids in catalog.items():
        if name in rolls or any(mid.startswith("riven95_") for mid in ids):
            groups[name].update(ids)

    def side(ids):
        sides = {AFFIX_DEFS.get(mid, {}).get("Type") for mid in ids}
        return sides.pop() if len(sides) == 1 else None

    tags = BASE_TAGS.get(base, set())
    emit(
        "item",
        rankCounts={mid: len(a.get("Tiers", [])) for mid, a in AFFIX_DEFS.items()},
        modTypes={mid: a.get("Type") for mid, a in AFFIX_DEFS.items()},
        sides={k: side(ids) for k, ids in groups.items()},
        family=next(
            (
                label
                for tag, label in [
                    ("CoreTouched", "Core Touched"),
                    ("GnomeMade", "Gnome Made"),
                ]
                if tag in tags
            ),
            "",
        ),
        base=base,
        uid=uid,
        primal=uid in p.PRIMAL_UNIQUES,
        rarity=rarity,
        title=title,
        ilvl=ilvl,
        rows=scoped_rows,
        mods={k: sorted(v) for k, v in groups.items()},
        tiers={
            k: info
            for k, v in rolls.items()
            if (info := tier_ranges(base, catalog[k], v, ilvl, marks.get(k)))
            and (not uid or k in marks)
        },
        rolls=rolls,
        implicit=implicits,
        lines=lines,
        source=source,
        background=background,
    )


def capture():
    point = wintypes.POINT()
    p.user.GetCursorPos(ctypes.byref(point))
    rect = wintypes.RECT()
    p.user.GetWindowRect(p.user.GetForegroundWindow(), ctypes.byref(rect))
    left = max(rect.left, point.x - 980)
    right = min(rect.right, point.x + 980)
    top = max(rect.top, point.y - 1050)
    bottom = min(rect.bottom, point.y + 1050)
    with tempfile.TemporaryDirectory() as tmp:
        path = pathlib.Path(tmp) / "tooltip.png"
        image = ImageGrab.grab((left, top, right, bottom), all_screens=True)
        emit("scanning", x=point.x, y=point.y)
        image.save(path)
        scan(path, image, (point.x - left, point.y - top))


def scan(path, image, cursor):
    lines = hovered_item_lines(p.recognize(path))
    choices = p.candidates(lines, cursor)
    if not choices:
        emit(
            "unreadable",
            message="Не удалось определить предмет. Выбери базу или уник вручную.",
        )
        return
    _, base, uid, rarity, i = choices[0]
    anchor = lines[i]
    left, top = p.pos(anchor["x"]), p.pos(anchor["y"])
    header_index = next(
        (
            j
            for j, s in enumerate(lines)
            if abs(p.pos(s["x"]) - left) < 24
            and 0 <= p.pos(s["y"]) - top <= 130
            and re.match(r"^(Magic|Rare|Normal|Unique)\s", s["text"], re.I)
        ),
        i,
    )
    centered_rune = base == "dwarven_rune" and re.fullmatch(
        r"dwarven rune (normal|magic|rare)", p.norm(anchor["text"])
    )
    body_left = None
    if centered_rune:
        body_left = next(
            (
                p.pos(row["x"])
                for row in lines
                if 0 < p.pos(row["y"]) - top < 300
                and left - 210 <= p.pos(row["x"]) <= left
                and (
                    row["text"].lower().startswith("market:")
                    or p.norm(row["text"]).endswith("to maximum life")
                )
            ),
            None,
        )
    explicit, implicit = p.item_lines(lines, header_index, image, base, body_left)
    bottom = p.pos(lines[header_index]["y"])
    parts = []
    for line in reversed(lines[:header_index]):
        y = p.pos(line["y"])
        if abs(p.pos(line["x"]) - left) >= 24 or y >= bottom:
            continue
        if bottom - y > 55 or p.norm(line["text"]) == "currently equipped":
            break
        if re.search(
            r"[+%•]|\b(?:monsters|item rarity|pack size|rupture)\b", line["text"], re.I
        ):
            break
        name_part = re.sub(r"^(?:Buy\s+)+", "", line["text"].strip(), flags=re.I)
        if not name_part or re.fullmatch(r"(?:Buy\s*)+", name_part, re.I):
            break
        parts.append(name_part)
        bottom = y
        if header_index != i and line is anchor:
            break
    title = " ".join(reversed(parts)) or None
    if centered_rune:
        title = next(
            (
                row["text"].strip()
                for row in sorted(lines, key=lambda row: p.pos(row["y"]), reverse=True)
                if 6 < top - p.pos(row["y"]) < 48
                and abs(p.pos(row["x"]) - left) < 150
                and re.search(r"\bdwarven rune\b", row["text"], re.I)
            ),
            title,
        )
    if base.startswith("rune_"):
        rarity = ""
        title = p.BASE.get(base, base)
        if p.norm(anchor["text"]).endswith(" rune") and not title.lower().endswith(
            " rune"
        ):
            title += " Rune"
    if uid:
        title = p.UNIQUE[uid][0]
    if not title:
        title = p.BASE[base]
    left, top = p.pos(anchor["x"]), p.pos(anchor["y"])
    top = p.pos(lines[header_index]["y"])
    header = " ".join(
        s["text"]
        for s in lines
        if -15 <= p.pos(s["x"]) - left < 440 and abs(p.pos(s["y"]) - top) < 65
    )
    level = re.search(r"item level\s+(\d+)", header, re.I)
    item(
        base,
        uid,
        rarity,
        title,
        explicit,
        implicit,
        "ocr",
        int(level[1]) if level else None,
    )


def refresh():
    try:
        queue_in.put(("market", p.download(market)))
    except Exception as exc:
        queue_in.put(("status", "Ошибка обновления рынка: " + str(exc)))


def read_commands():
    for line in sys.stdin:
        try:
            data = json.loads(line)
            queue_in.put(("command", data))
        except ValueError:
            continue
    queue_in.put(("exit", None))


def main():
    global market, last_check
    ctypes.windll.shcore.SetProcessDpiAwareness(2)
    threading.Thread(target=p.hotkeys, args=(queue_in, stop), daemon=True).start()
    threading.Thread(target=read_commands, daemon=True).start()
    load_catalog()
    if len(sys.argv) == 3 and sys.argv[1] == "--tooltip-file":
        from PIL import Image

        path = pathlib.Path(sys.argv[2]).resolve()
        with Image.open(path) as img:
            scan(path, img, (45, 65))
    refreshing = False
    while True:
        try:
            if not refreshing and (
                not last_check or time.monotonic() - last_check > 310
            ):
                refreshing = True
                last_check = time.monotonic()
                threading.Thread(target=refresh, daemon=True).start()
            try:
                k, v = queue_in.get(timeout=1)
            except queue.Empty:
                continue
            if k == "exit":
                break
            if k == "command" and v.get("type") == "capture-key":
                p.capture_binding = v.get("key", "")
            if k == "capture":
                capture()
            if k == "market":
                refreshing = False
                market = v
                load_catalog()
                if current:
                    item(*current, background=True)
            if k == "status":
                if v.startswith("Ошибка обновления"):
                    refreshing = False
                emit("status", message=v)
            if k == "command" and v.get("type") == "game-search":
                from game_search import apply

                error = apply(v.get("name", ""), v.get("mods", ""), v.get("rarity", ""))
                emit("game-search-result", message=error)
            if k == "command" and v.get("type") == "trade-search":
                item("", "", "", "Item search", [], [], "trade")
            if k == "command" and v.get("type") == "search-rows":
                rows = []
                for row in market[1]:
                    mods = {
                        (f"{row[1]}/{key}" if key.startswith("unique:") else key): value
                        for key, value in row[3].items()
                    }
                    rows.append(
                        [
                            *row[:3],
                            mods,
                            *row[4:9],
                            [row[9][0]] if len(row) > 9 else None,
                            listing_ranks(row),
                        ]
                    )
                emit("search-rows", rows=rows, date=market[0])
            if k == "command" and v.get("type") == "appraise":
                appraise(v)
            if k == "command" and v.get("type") == "listing-card":
                lid = v.get("id")
                row = next(
                    (r for r in market[1] if len(r) > 9 and r[9][0] == lid), None
                )
                emit("listing-card", id=lid, card=listing_card(row) if row else None)
            if k == "command" and v.get("type") == "market-lots":
                listing_details(v)
            if k == "command" and v.get("type") == "item":
                base = v.get("base", "")
                uid = v.get("uid", "")
                rarity = v.get("rarity", "")
                if uid in p.UNIQUE:
                    base = p.UNIQUE[uid][1]
                    rarity = "Unique"
                if base in p.BASE:
                    item(
                        base,
                        uid,
                        rarity,
                        p.UNIQUE[uid][0] if uid in p.UNIQUE else p.BASE[base],
                        [],
                        [],
                        "manual",
                    )
        except Exception as exc:
            emit("unreadable", message=str(exc))
    stop.set()


if __name__ == "__main__":
    main()
