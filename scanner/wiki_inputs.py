import hashlib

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
