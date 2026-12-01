"""HUD summaries built from exact item and listing IDs in the current snapshot."""


def hud_market(rows, book):
    offers = []
    floors = {}
    sellers = {}
    unpriced = set()
    ask = book.get("rivenstone", {}).get("buy")
    for row in rows:
        base, uid, _, _, prices, seller, _, count = row[:8]
        if count <= 0 or not prices:
            continue
        if base == "matpack_rivenstone" and prices.keys() == {"gloomsilver"}:
            if len(row) > 9 and row[9] and prices["gloomsilver"] > 0:
                offers.append(
                    dict(
                        id=str(row[9][0]),
                        cost=prices["gloomsilver"],
                        count=count,
                        seller=seller,
                    )
                )
        if not uid:
            continue
        if prices.keys() - {"gloomsilver", "rivenstone"} or (
            "gloomsilver" in prices and not ask
        ):
            unpriced.add(uid)
            continue
        price = (
            prices.get("rivenstone", 0) + prices.get("gloomsilver", 0) / (ask or 1)
        ) / count
        floors[uid] = min(price, floors.get(uid, price))
        sellers.setdefault(uid, set()).add(seller)
    valuable = {
        uid: price
        for uid, price in floors.items()
        if uid not in unpriced and price >= 5 and len(sellers[uid]) >= 2
    }
    return dict(rivenOffers=offers, valuablePickups=valuable)
