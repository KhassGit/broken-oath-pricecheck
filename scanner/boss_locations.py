import json
from pathlib import Path


def boss_locations(data):
    def read(name):
        return json.loads((data / "Rifts" / name).read_bytes())

    zones = read("biomes.json")["variants"]
    raids = [r for r in read("sigils.json")["Recipes113"] if "raiders" in r["SigilIds"]]
    locations = {}
    for boss in read("bosses.json")["guardians"]:
        eligible = [
            z
            for z in zones
            if z.get("bShipped")
            and any(row["Guardian"] == boss["Id"] for row in z.get("GuardianPool", []))
        ]
        if eligible:
            locations[boss["Name"]] = {
                "zones": [z["Name"] for z in eligible],
                "raidMaps": {
                    r["Name"]: [z["Name"] for z in eligible if z["Id"] in r["LandIds"]]
                    for r in raids
                    if any(z["Id"] in r["LandIds"] for z in eligible)
                },
                "signature": boss.get("SignatureUniques", []),
            }
    rules = read("pinnacle91.json")
    for boss in rules["Bosses"]:
        locations[boss["Title"]] = {
            "alias": boss["Id"].replace("_", " ").title(),
            "land": next(z["Name"] for z in zones if z["Id"] == boss["Land"]),
            "fragment": boss["Fragment"],
            "need": rules["Need"],
            "unlock": rules["UnlockLevel"],
            "fragmentLevel": rules["DropFromLevel"],
            "own": boss["Own"],
            "chance": rules["OwnChance"],
            "uber": rules["UberOwnChance"],
            "uberLevel": rules["UberLevel"],
        }
    return locations


if __name__ == "__main__":
    import sys

    path = Path(__file__).resolve().parents[1] / "desktop/guides/bossLocations.json"
    path.write_text(
        json.dumps(boss_locations(Path(sys.argv[1])), indent=2) + "\n", encoding="utf8"
    )
