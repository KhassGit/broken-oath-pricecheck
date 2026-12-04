"""Build one shared SC Trade equipment index from the public ladder."""

import concurrent.futures
import json
import pathlib
import sys
import time
from urllib.request import urlopen

ROOT = (
    "https://clqwoilqnxutwsvdlrth.supabase.co/storage/v1/object/public/public-api/v1/"
)


def read(path):
    for attempt in range(3):
        try:
            with urlopen(ROOT + path, timeout=25) as response:
                return json.load(response)
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def index(folder, league="bt1-sc-trade"):
    file = pathlib.Path(folder) / "ladder.json"
    ladder = read(f"ladder/{league}.json")
    previous = json.loads(file.read_text()) if file.exists() else {}
    cached = {h["hero"]: h for h in previous.get("heroes", [])}

    keystones = {k["id"] for k in read(f"meta/{league}.json")["keystones"]}

    def equipment(hero):
        if not hero.get("has_build") or not hero.get("build"):
            return hero
        old = cached.get(hero["hero"], {})
        if old.get("updated_at") == hero.get("updated_at") and "skill_links" in old:
            return dict(
                hero,
                **{
                    k: old[k]
                    for k in (
                        "worn",
                        "bases",
                        "gems",
                        "keys",
                        "gear_keys",
                        "skill_links",
                    )
                },
            )
        try:
            build = read(hero["build"])["build"]
        except OSError:
            return hero
        used = set(build.get("hotbar", [])) | {
            k for k, v in build.get("skill_damage", {}).items() if v > 0
        }
        gems = {
            gem
            for skill in build["skills"]
            if not used or skill["skill"] in used
            for gem in [skill["skill"], *skill.get("supports", [])]
        }
        return dict(
            hero,
            skill_links={
                skill: sorted(
                    {
                        support
                        for row in build["skills"]
                        if row["skill"] == skill
                        for support in row.get("supports", [])
                        if support and support.lower() not in ("hidden", "none")
                    }
                )
                for skill in {
                    row["skill"]
                    for row in build["skills"]
                    if row.get("skill")
                    and row["skill"].lower() not in ("hidden", "none")
                    and (not used or row["skill"] in used)
                }
            },
            gear_keys=[
                [i["base"].lower(), (i.get("unique") or "").lower(), i["rarity"]]
                for i in build["items"]
            ],
            gems=sorted(gems),
            bases=sorted({i["base"] for i in build["items"]}),
            keys=sorted(set(build.get("passive_nodes", [])) & keystones),
            worn=sorted(
                {
                    item["unique"].lower()
                    for item in build["items"]
                    if item.get("unique")
                }
            ),
        )

    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        heroes = list(pool.map(equipment, ladder["heroes"]))
    covered = sum("worn" in h for h in heroes)
    if not covered and any(h.get("build") for h in heroes):
        raise ValueError("No public equipment profiles available")
    file.write_text(
        json.dumps(
            {"time": ladder["generated_at"], "heroes": heroes, "covered": covered},
            separators=(",", ":"),
        )
    )
    print(f"{covered}/{len(heroes)} profiles indexed")


if __name__ == "__main__":
    index(*sys.argv[1:])
