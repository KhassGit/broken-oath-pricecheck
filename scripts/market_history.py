"""Public trade league aggregates. Archive UTC hourly observations and maintain compact feeds for the overlay."""

import collections
import concurrent.futures
import datetime as dt
import json
import pathlib
import re
import statistics
import sys
from urllib.request import urlopen

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scanner"))
from currency_quotes import exchange_rates, silver_price

API = "https://api.playbrokenoath.com/v1/"


def fetch(path):
    with urlopen(API + path, timeout=45) as response:
        return json.load(response)


def record(folder, league):
    def market(path):
        return fetch(f"market/{league}/{path}")

    index = market("index.json")
    stamp = index["generated_at"]
    day = dt.date.fromisoformat(stamp[:10])
    listings = {}
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        for page in pool.map(market, index["files"]):
            for row in page["listings"]:
                listings[row["id"]] = row
    if len(listings) != index["total"] or market("index.json")["generated_at"] != stamp:
        raise RuntimeError("Market snapshot changed; retry later")
    groups = collections.defaultdict(list)

    def order(row):
        costs = {k: v for k, v in (row.get("price_resources") or {}).items() if v > 0}
        if row["price_gold"] > 0:
            costs["gold"] = row["price_gold"]
        return (
            row["base"].lower(),
            costs,
            row["seller"],
            max(1, row["item"].get("count", 1)),
        )

    book = exchange_rates(map(order, listings.values()))
    for row in listings.values():
        _, costs, _, count = order(row)
        if not costs:
            continue
        converted = silver_price(costs, count, book)
        if converted is not None and set(costs) <= {"gloomsilver", "rivenstone"}:
            currency, amount = "gloomsilver", converted * count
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

    pathlib.Path(folder).mkdir(parents=True, exist_ok=True)
    file = pathlib.Path(folder) / "history.json"
    days = json.loads(file.read_text()) if file.exists() else {}
    days = {
        k: v
        for k, v in days.items()
        if day - dt.timedelta(days=29) <= dt.date.fromisoformat(k) <= day
    }
    snapshot = {
        "time": stamp,
        "directQuotes": True,
        "exchange": {
            coin: quote["rate"] for coin, quote in book.items() if quote.get("rate")
        },
        "capped": index["capped"],
        "rows": [summarize(key, values) for key, values in sorted(groups.items())],
    }
    archive_hour(folder, snapshot, days.values())
    days[str(day)] = snapshot
    file.write_text(json.dumps(days, separators=(",", ":")), encoding="utf8")
    print(stamp, len(groups), "series", len(days), "days")


def archive_hour(folder, snapshot, daily_history):
    root = pathlib.Path(folder)
    recent_file = root / "recent-hours.json"
    recent = json.loads(recent_file.read_bytes()) if recent_file.exists() else {}
    for entry in [*daily_history, snapshot]:
        if not entry.get("directQuotes"):
            continue
        time = dt.datetime.fromisoformat(entry["time"]).astimezone(dt.UTC)
        hour = time.replace(minute=0, second=0, microsecond=0)
        key = hour.isoformat(timespec="seconds")
        if key in recent and recent[key]["time"] >= entry["time"]:
            continue
        archive = root / "hours" / str(hour.date()) / f"{hour:%H}.json"
        archive.parent.mkdir(parents=True, exist_ok=True)
        if (
            not archive.exists()
            or json.loads(archive.read_bytes())["time"] < entry["time"]
        ):
            archive.write_text(
                json.dumps(entry, separators=(",", ":")), encoding="utf8"
            )
        recent[key] = entry
    cutoff = dt.datetime.fromisoformat(snapshot["time"]) - dt.timedelta(hours=48)
    recent = {
        k: v
        for k, v in recent.items()
        if dt.datetime.fromisoformat(v["time"]) >= cutoff
    }
    recent_file.write_text(json.dumps(recent, separators=(",", ":")), encoding="utf8")


def active_leagues():
    now = dt.datetime.now(dt.UTC)
    return [
        row["id"]
        for row in fetch("leagues.json")["leagues"]
        if row.get("trade")
        and re.fullmatch(r"[a-z0-9]+-(sc|hc)-trade", row["id"])
        and dt.datetime.fromisoformat(row["starts_at"])
        <= now
        < dt.datetime.fromisoformat(row["ends_at"])
    ]


if __name__ == "__main__":
    if sys.argv[1:] == ["--list"]:
        print(json.dumps(active_leagues()))
    else:
        root = pathlib.Path(sys.argv[1])
        leagues = sys.argv[2:] or active_leagues()
        for league in leagues:
            if not re.fullmatch(r"[a-z0-9]+-(sc|hc)-trade", league):
                raise ValueError("Invalid public trade league")
            record(
                root if league == "bt1-sc-trade" else root / "leagues" / league, league
            )
