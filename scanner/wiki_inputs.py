import hashlib
import json

INPUT_AREAS = {
    "Catalog": "game catalogue and icons",
    "Gameplay": "skills, passives, monsters, flasks, combat and codex",
    "Items": "items, affixes, runes, jewels, crafting and price check",
    "Rifts": "bosses, sigils, drop sources, farm rewards and ladder",
    "Zones": "encounters, destinations and drop sources",
    "UI": "in-game guide, labels and keywords",
}

CODE_INPUTS = (
    "Binaries/Win64/BrokenOath-Win64-Shipping.exe",
    "Content/Paks/BrokenOath-Windows.pak",
)


def code_hashes(data):
    hashes = {}
    for key in CODE_INPUTS:
        path = data.parent / key
        if path.is_file():
            with path.open("rb") as stream:
                digest = hashlib.sha256()
                for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                    digest.update(chunk)
                hashes[key] = digest.hexdigest()
    return hashes


def input_snapshot(data):
    tables = {}
    for folder in INPUT_AREAS:
        directory = data / folder
        if not directory.is_dir():
            raise ValueError(f"Missing game data directory: {directory}")
        for path in directory.rglob("*.json"):
            tables[path.relative_to(data).as_posix()] = hashlib.sha256(
                path.read_bytes()
            ).hexdigest()
    if "Items/runes.json" not in tables:
        raise ValueError("Missing Items/runes.json; verify your game installation.")
    runtime = code_hashes(data)
    if set(runtime) != set(CODE_INPUTS):
        raise ValueError("Game executable or configuration package missing")
    files = {"tables": tables, "runtime": runtime}
    digest = hashlib.sha256(json.dumps(files, sort_keys=True).encode()).hexdigest()
    return {"schema": 1, "inputDigest": digest, **files}
