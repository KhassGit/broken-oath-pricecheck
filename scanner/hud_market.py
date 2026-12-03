"""HUD summaries built from exact item and listing IDs in the current snapshot."""

from collections import defaultdict
from math import ceil, isfinite


def evidence(orders):
    prices = sorted(orders.values())
    if not prices:
        return {}
    result = {"low": prices[0], "high": prices[-1], "sellers": len(prices)}
    # A majority must agree, including at least three independently priced sellers.
    needed = max(3, ceil(len(prices) * 2 / 3))
    for i in range(len(prices) - needed + 1):
        if prices[i + needed - 1] <= prices[i] * 1.5:
            result["rate"] = prices[i]
            break
    return result


def add_order(orders, key, seller, price):
    seller = (seller or "").strip().casefold()
    if seller and price > 0 and isfinite(price):
        orders[key][seller] = min(price, orders[key].get(seller, price))


def hud_market(rows, book, socket_runes):
    offers = []
    exchange = defaultdict(dict)
    for base, _, _, _, prices, seller, _, count, *_ in rows:
        if base == "matpack_rivenstone" and count > 0 and len(prices) == 1:
            coin, amount = next(iter(prices.items()))
            if coin in {"gloomsilver", "gold"} and amount > 0:
                add_order(exchange, coin, seller, count / amount)
        elif (
            base in {"matpack_gloomsilver", "matpack_gold"}
            and count > 0
            and prices.keys() == {"rivenstone"}
        ):
            add_order(
                exchange,
                base.removeprefix("matpack_"),
                seller,
                prices["rivenstone"] / count,
            )
    rates = {coin: evidence(values) for coin, values in exchange.items()}
    riven = book.get("rivenstone", {})
    silver_per_riven = riven.get("rate")
    if silver_per_riven and silver_per_riven > 0:
        rates.setdefault("gloomsilver", {}).setdefault("rate", 1 / silver_per_riven)
    gold_quote = rates.setdefault("gold", {})
    silver_per_gold = book.get("gold", {}).get("rate")
    if (
        silver_per_gold
        and silver_per_gold > 0
        and silver_per_riven
        and silver_per_riven > 0
    ):
        gold_quote.setdefault("rate", silver_per_gold / silver_per_riven)
    elif riven.get("goldAsk", 0) > 0:
        gold_quote.setdefault("rate", 1 / riven["goldAsk"])
    if not gold_quote:
        del rates["gold"]
    quotes = defaultdict(dict)

    for row in rows:
        base, uid, _, _, prices, seller, _, count = row[:8]
        if count <= 0 or not prices:
            continue
        if (
            base == "matpack_rivenstone"
            and prices.keys() == {"gloomsilver"}
            and len(row) > 9
            and row[9]
            and prices["gloomsilver"] > 0
        ):
            offers.append(
                {
                    "id": str(row[9][0]),
                    "cost": prices["gloomsilver"],
                    "count": count,
                    "seller": seller,
                }
            )
        key = None
        if uid and str(row[2]).lower() == "unique":
            key = "item:" + uid
        elif (
            base.startswith("rune_")
            and base[5:] in socket_runes
            and str(row[2]).lower() == "normal"
        ):
            key = "item:" + base
        elif base.startswith("matpack_"):
            key = base
        if uid and (row[11:12] and row[11] or len(row) > 12 and any(row[12].values())):
            continue
        if not key:
            continue
        total = 0
        for coin, amount in prices.items():
            rate = 1 if coin == "rivenstone" else rates.get(coin, {}).get("rate")
            if not rate or amount <= 0:
                break
            total += rate * amount
        else:
            add_order(quotes, key, seller, total / count)
    items = {}
    for key, values in quotes.items():
        quote = evidence(values)
        if key.startswith("item:"):
            items[key[5:]] = quote
        else:
            coin = key.removeprefix("matpack_")
            if coin not in {"gold", "gloomsilver", "rivenstone"}:
                rates[coin] = quote
    return {"rivenOffers": offers, "lootQuotes": {"items": items, "coins": rates}}
