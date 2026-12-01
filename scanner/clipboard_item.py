"""Read a fresh item export from the foreground game, then release the clipboard."""

import ctypes
from ctypes import wintypes
import re
import time


def parse_item(text, bases, uniques, intrinsic, slots, primal_ids=(), flavours=None):
    if not text or len(text) > 32768 or "\0" in text:
        return
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if not lines or len(lines) > 256:
        return
    title = lines[0]
    # Stackable rune and jewel exports may lead with their exact catalog name.
    stack = [
        key
        for key, name in bases.items()
        if key.startswith(("rune_", "matpack_"))
        and title.casefold() in (name.casefold(), name.casefold() + " rune")
    ]
    if len(stack) == 1 and (len(lines) == 1 or "·" not in lines[1]):
        return (stack[0], "", "", title, [], [], "clipboard", None)
    if len(lines) < 2:
        return
    header = re.fullmatch(
        r"(.+?)\s*·\s*(Normal|Magic|Rare|Unique)(?:\s+(.+))?", lines[1], re.I
    )
    body_start = 2
    if header:
        name, rarity, slot = header.groups()
    else:
        body_start = 2 if lines[1].casefold().startswith("rarity:") else 3
        if len(lines) < body_start:
            return
        rarity_line = re.fullmatch(
            r"Rarity:\s*(Normal|Magic|Rare|Unique)(?:\s*·\s*(.+))?",
            lines[body_start - 1],
            re.I,
        )
        if not rarity_line:
            return
        rarity, slot = rarity_line.groups()
        name = title if body_start == 2 else lines[1]
        if body_start == 2 and slot and slot.casefold().startswith("idol "):
            padded = " " + title.casefold() + " "
            names = {
                value
                for key, value in bases.items()
                if key.startswith("idol_") and " " + value.casefold() + " " in padded
            }
            if len(names) == 1:
                name = names.pop()
    candidates = [
        key for key, v in bases.items() if v.casefold() == name.strip().casefold()
    ]
    if len(candidates) > 1 and slot:
        candidates = [
            k for k in candidates if slots.get(k, [""])[0].casefold() == slot.casefold()
        ]
    uid = ""
    if rarity.lower() == "unique":
        matches = [
            (k, v[1])
            for k, v in uniques.items()
            if v[0].casefold() == title.casefold() and v[1] in candidates
        ]
        if len(matches) > 1:
            metadata = "\n".join(lines[1:]).split("--------", 1)[0]
            markers = re.findall(
                r"(?i)(?:^|[·\n])\s*(non[- ]primal|primal)\s*(?=$|[·\n])", metadata
            )
            if markers:
                matches = [
                    pair
                    for pair in matches
                    if (pair[0] in primal_ids) == (markers[0].lower() == "primal")
                ]
            # Some uniques share the display name but grant different Aspects,
            # supports or keystones. Intersect only exact, observed mod lines.
            variants = {
                k: {line.strip().casefold() for line in uniques[k][2]}
                for k, _ in matches
            }
            possible = set(variants)
            for line in lines[2:]:
                supporting = {
                    k for k, mods in variants.items() if line.casefold() in mods
                }
                if supporting:
                    possible.intersection_update(supporting)
            matches = [pair for pair in matches if pair[0] in possible]
        if len(matches) != 1:
            return
        uid, base = matches[0]
    elif len(candidates) == 1:
        base = candidates[0]
    else:
        return
    sections = re.split(r"(?m)^-{3,}$", "\n".join(lines[body_start:]))
    ilvl = re.search(r"(?im)^Item level\s*:?\s*(\d+)\b", sections[0])
    implicit = []
    explicit = []
    expected = {s.casefold() for s in intrinsic.get(base, [])}
    mod_blocks = []
    for section in sections[1:]:
        rows = section.strip().splitlines()
        if not rows or (uid and flavours and " ".join(rows) == flavours.get(uid)):
            continue
        if re.match(
            r"^(Sockets?:|Forge Potential\b|Crafted:|Runes give\b)", rows[0], re.I
        ):
            continue
        block = []
        for row in rows:
            if re.match(
                r"^(Sockets?:|Forge Potential\b|Crafted:|Runes give\b)", row, re.I
            ):
                break
            if not row.casefold().startswith("vowbound:"):
                block.append(row)
        if block:
            mod_blocks.append(block)
    # Unique exports may finish with a separate flavour-text paragraph.
    if (
        uid
        and len(mod_blocks) == 3
        and all(row.endswith((".", "!", "?")) for row in mod_blocks[-1])
    ):
        mod_blocks.pop()
    if len(mod_blocks) > 2:
        return
    for index, block in enumerate(mod_blocks):
        for row in block:
            if (len(mod_blocks) == 2 and index == 0) or row.casefold() in expected:
                implicit.append(row)
                expected.discard(row.casefold())
            else:
                explicit.append(row)
    return (
        base,
        uid,
        rarity.title(),
        title,
        explicit,
        implicit,
        "clipboard",
        int(ilvl[1]) if ilvl else None,
    )


def fresh_text(user, binding):
    if binding.casefold() == "ctrl+c":
        return
    hwnd = user.GetForegroundWindow()
    if not hwnd or any(
        user.GetAsyncKeyState(k) & 0x8000 for k in (0x10, 0x12, 0x5B, 0x5C, 0x43)
    ):
        return
    before = user.GetClipboardSequenceNumber()
    ctrl = bool(user.GetAsyncKeyState(0x11) & 0x8000)
    if not ctrl:
        user.keybd_event(0x11, 0, 0, 0)
    try:
        user.keybd_event(0x43, 0, 0, 0)
        user.keybd_event(0x43, 0, 2, 0)
    finally:
        if not ctrl:
            user.keybd_event(0x11, 0, 2, 0)
    kernel = ctypes.windll.kernel32
    user.GetClipboardData.restype = wintypes.HANDLE
    user.GetClipboardOwner.restype = wintypes.HWND
    user.GetWindowThreadProcessId.argtypes = [
        wintypes.HWND,
        ctypes.POINTER(wintypes.DWORD),
    ]
    kernel.GlobalLock.argtypes = [wintypes.HANDLE]
    kernel.GlobalLock.restype = ctypes.c_void_p
    kernel.GlobalUnlock.argtypes = [wintypes.HANDLE]
    kernel.GlobalSize.argtypes = [wintypes.HANDLE]
    kernel.GlobalSize.restype = ctypes.c_size_t
    pid = wintypes.DWORD()
    user.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    deadline = time.monotonic() + 0.25
    while time.monotonic() < deadline and hwnd == user.GetForegroundWindow():
        if user.GetClipboardSequenceNumber() != before and user.OpenClipboard(None):
            try:
                owner = wintypes.DWORD()
                user.GetWindowThreadProcessId(
                    user.GetClipboardOwner(), ctypes.byref(owner)
                )
                if owner.value != pid.value or not user.IsClipboardFormatAvailable(13):
                    return
                handle = user.GetClipboardData(13)
                size = kernel.GlobalSize(handle) if handle else 0
                if 2 <= size <= 65536:
                    addr = kernel.GlobalLock(handle)
                    if addr:
                        try:
                            return ctypes.wstring_at(addr, size // 2).split("\0", 1)[0]
                        finally:
                            kernel.GlobalUnlock(handle)
            finally:
                user.CloseClipboard()
        time.sleep(0.008)
