"""Public SC Trade aggregates only. Keep one observation per UTC date."""

import collections
import concurrent.futures
import datetime as dt
import json
import pathlib
import statistics
import sys
from urllib.request import urlopen

API = "https://clqwoilqnxutwsvdlrth.supabase.co/storage/v1/object/public/public-api/v1/market/bt1-sc-trade/"


def fetch(path):
    with urlopen(API + path, timeout=45) as response:
        return json.load(response)


def record(folder):
    index = fetch("index.json")
    stamp = index["generated_at"]
    day = dt.date.fromisoformat(stamp[:10])
    listings = {}
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        for page in pool.map(fetch, index["files"]):
            for row in page["listings"]:
                listings[row["id"]] = row
    if len(listings) != index["total"] or fetch("index.json")["generated_at"] != stamp:
        raise RuntimeError("Market snapshot changed; retry later")
    groups = collections.defaultdict(list)
    for row in listings.values():
        costs = {k: v for k, v in (row.get("price_resources") or {}).items() if v > 0}
        if row["price_gold"] > 0:
            costs["gold"] = row["price_gold"]
        if not costs:
            continue
        if set(costs) <= {"gloomsilver", "rivenstone"}:
            currency, amount = (
                "gloomsilver",
                costs.get("gloomsilver", 0) + 60 * costs.get("rivenstone", 0),
            )
        elif len(costs) == 1:
            currency, amount = next(iter(costs.items()))
        else:
            continue
        key = (
            row["base"].lower(),
            (row.get("unique") or "").lower(),
            row["rarity"],
            row.get("slot", ""),
            currency,
        )
        groups[key].append(amount / max(1, row["item"].get("count", 1)))

    def summarize(key, values):
        floor = min(values)
        near = sum(price <= floor * 1.1 + 1e-10 for price in values)
        return [
            *key,
            round(statistics.median(values), 4),
            round(floor, 4),
            len(values),
            near,
        ]

    file = pathlib.Path(folder) / "history.json"
    days = json.loads(file.read_text()) if file.exists() else {}
    days = {
        k: v
        for k, v in days.items()
        if day - dt.timedelta(days=29) <= dt.date.fromisoformat(k) <= day
    }
    days[str(day)] = {
        "time": stamp,
        "capped": index["capped"],
        "rows": [summarize(key, values) for key, values in sorted(groups.items())],
    }
    file.write_text(json.dumps(days, separators=(",", ":")), encoding="utf8")
    print(stamp, len(groups), "series", len(days), "days")


if __name__ == "__main__":
    record(sys.argv[1])
