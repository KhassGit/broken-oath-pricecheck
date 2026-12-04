"""Exercise a Windows portable release twice with isolated state and one extraction."""

import argparse
import ctypes
import hashlib
import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
from contextlib import contextmanager
from ctypes import wintypes
from pathlib import Path
from zipfile import ZipFile


def digest(stream):
    return hashlib.file_digest(stream, "sha256").hexdigest()


def inventory(root):
    files = {}
    for path in root.rglob("*"):
        if path.is_file():
            with path.open("rb") as stream:
                files[path.relative_to(root).as_posix()] = digest(stream)
    return files


@contextmanager
def deny_archive_access(path):
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    open_file = kernel.CreateFileW
    open_file.argtypes = [
        wintypes.LPCWSTR,
        wintypes.DWORD,
        wintypes.DWORD,
        ctypes.c_void_p,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.HANDLE,
    ]
    open_file.restype = wintypes.HANDLE
    kernel.CloseHandle.argtypes = [wintypes.HANDLE]
    handle = open_file(str(path), 0x80000000, 0, None, 3, 0, None)
    if handle == ctypes.c_void_p(-1).value:
        raise ctypes.WinError(ctypes.get_last_error())
    try:
        try:
            with path.open("rb"):
                raise RuntimeError("Archive is still readable")
        except PermissionError as error:
            if error.winerror not in (None, 32):
                raise
        yield
    finally:
        kernel.CloseHandle(handle)


def smoke(exe, state):
    profile = state / "profile"
    saved = state / "Saved"
    for folder in (profile, saved / "SaveGames", saved / "Logs", state / "logs"):
        folder.mkdir(parents=True)
    process = subprocess.Popen(
        [
            str(exe),
            "--test-windows",
            f"--user-data-dir={profile}",
            "--remote-debugging-port=0",
            "--enable-logging=file",
            f"--log-file={state / 'logs' / 'electron.log'}",
        ],
        cwd=state,
        env={**os.environ, "BROKEN_OATH_SAVED": str(saved)},
    )
    try:
        deadline = time.monotonic() + 40
        while time.monotonic() < deadline and process.poll() is None:
            try:
                port = (profile / "DevToolsActivePort").read_text().splitlines()[0]
                with urllib.request.urlopen(
                    f"http://127.0.0.1:{int(port)}/json/list", timeout=2
                ) as response:
                    pages = json.load(response)
                if any(
                    p["type"] == "page"
                    and p["url"].split("?")[0].endswith("/index.html")
                    for p in pages
                ):
                    return
            except (OSError, ValueError, IndexError):
                pass
            time.sleep(0.2)
        raise RuntimeError(f"No application page for PID {process.pid}")
    finally:
        if process.poll() is None:
            subprocess.run(
                ["taskkill", "/PID", str(process.pid), "/T", "/F"],
                check=True,
                stdout=subprocess.DEVNULL,
            )
        process.wait(timeout=10)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    archive = parser.parse_args().archive.resolve(strict=True)
    checksums = archive.with_name("SHA256SUMS.txt").read_text(encoding="utf-8-sig")
    with archive.open("rb") as stream:
        checksum = digest(stream)
    if not any(
        line.split() == [checksum, archive.name] for line in checksums.splitlines()
    ):
        raise ValueError("Archive differs from release checksum")
    with tempfile.TemporaryDirectory(prefix="oath-qa-suite-") as suite:
        build = Path(suite) / "build"
        with ZipFile(archive) as package:
            expected = {}
            for entry in package.infolist():
                if not entry.is_dir():
                    with package.open(entry) as stream:
                        expected[entry.filename] = digest(stream)
            package.extractall(build)
        exe = build / "oath.tools" / "oath.tools.exe"
        identity = exe.stat()
        if inventory(build) != expected:
            raise ValueError("Extracted build differs from archive inventory")
        smoke(exe, Path(suite) / "run-1")
        with deny_archive_access(archive):
            if not os.path.samestat(identity, exe.stat()):
                raise RuntimeError("Executable was replaced")
            smoke(exe, Path(suite) / "run-2")
        if not os.path.samestat(identity, exe.stat()) or inventory(build) != expected:
            raise RuntimeError("QA changed the build")
        print(
            f"PASS: two isolated runs, same executable, archive locked for run 2, {len(expected)} verified files"
        )


if __name__ == "__main__":
    main()
