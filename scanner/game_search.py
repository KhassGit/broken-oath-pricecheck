"""Apply a user-reviewed query to the visible Sales Board Buy form."""

import ctypes
from ctypes import wintypes
from pathlib import Path
from tempfile import TemporaryDirectory
import time
from PIL import ImageGrab
import pricecheck as p


def controls(lines):
    words = {}
    for line in lines:
        tokens = line["text"].lower().split()
        if not isinstance(line["x"], list) and tokens == ["any", "rarity"]:
            tokens = ["rarity"]
        xs, ys = line["x"], line["y"]
        xs = xs if isinstance(xs, list) else [xs]
        ys = ys if isinstance(ys, list) else [ys]
        for token, x, y in zip(tokens, xs, ys):
            words.setdefault(token.strip(",."), []).append((x, y))
    title = next((l for l in lines if l["text"].strip().lower() == "sales board"), None)
    save = next((l for l in lines if l["text"].strip().lower() == "save search"), None)
    if not title or not save:
        return {}
    left, bottom = p.pos(save["x"]), p.pos(save["y"])
    top = p.pos(title["y"])

    def near(token, test):
        return next((pt for pt in words.get(token, []) if test(*pt)), None)

    clear = near(
        "clear", lambda x, y: x > left and 0 < bottom - y < (bottom - top) * 0.13
    )
    if not clear:
        return {}
    search = near("search", lambda x, y: x > clear[0] and abs(y - clear[1]) < 10)
    if not search:
        return {}
    fields = {"clear": clear, "search": search}
    for key, phrase in [("name", "name or base"), ("mods", "mods,")]:
        row = next(
            (
                l
                for l in lines
                if phrase in l["text"].lower()
                and top < p.pos(l["y"]) < clear[1]
                and p.pos(l["x"]) < clear[0]
            ),
            None,
        )
        if row:
            fields[key] = (p.pos(row["x"]), p.pos(row["y"]))
    any_rarity = near(
        "rarity", lambda x, y: left <= x < clear[0] and top < y < clear[1]
    )
    if not any_rarity:
        return {}
    for key in ["magic", "rare", "unique"]:
        pt = near(
            key,
            lambda x, y: any_rarity[0] < x < search[0] and abs(y - any_rarity[1]) < 12,
        )
        if pt:
            fields[key] = pt
    return fields


class Key(ctypes.Structure):
    _fields_ = [
        ("vk", wintypes.WORD),
        ("scan", wintypes.WORD),
        ("flags", wintypes.DWORD),
        ("time", wintypes.DWORD),
        ("extra", ctypes.c_size_t),
    ]


class Mouse(ctypes.Structure):
    _fields_ = [
        ("x", wintypes.LONG),
        ("y", wintypes.LONG),
        ("data", wintypes.DWORD),
        ("flags", wintypes.DWORD),
        ("time", wintypes.DWORD),
        ("extra", ctypes.c_size_t),
    ]


class Payload(ctypes.Union):
    _fields_ = [("key", Key), ("mouse", Mouse)]


class Input(ctypes.Structure):
    _fields_ = [("type", wintypes.DWORD), ("payload", Payload)]


def type_text(text, hwnd):
    for ch in text:
        if p.user.GetForegroundWindow() != hwnd:
            return False
        events = (Input * 2)(
            *(Input(1, Payload(key=Key(0, ord(ch), flag, 0, 0))) for flag in (4, 6))
        )
        if p.user.SendInput(2, events, ctypes.sizeof(Input)) != 2:
            return False
        time.sleep(0.035)
    return True


def focus_market_window():
    user = p.user
    windows = []
    enum_proc = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

    @enum_proc
    def find_game(window, _):
        title = ctypes.create_unicode_buffer(256)
        if user.IsWindowVisible(window):
            user.GetWindowTextW(window, title, len(title))
            if title.value.strip().casefold() == "broken oath":
                windows.append(window)
                return False
        return True

    user.EnumWindows(find_game, 0)
    hwnd = windows[0] if windows else None
    if not hwnd:
        return None
    if user.IsIconic(hwnd):
        user.ShowWindow(hwnd, 9)  # SW_RESTORE
    if user.GetForegroundWindow() != hwnd:
        foreground = user.GetForegroundWindow()
        other = user.GetWindowThreadProcessId(foreground, None) if foreground else 0
        current = ctypes.windll.kernel32.GetCurrentThreadId()
        attached = (
            other and other != current and user.AttachThreadInput(current, other, True)
        )
        try:
            user.SetForegroundWindow(hwnd)
        finally:
            if attached:
                user.AttachThreadInput(current, other, False)
    for _ in range(12):
        if user.GetForegroundWindow() == hwnd:
            return hwnd
        time.sleep(0.05)
    # Windows may deny foreground activation after the overlay hides. Only click
    # the inert Sales Board heading when the full Buy form is visibly identified.
    rect = wintypes.RECT()
    if user.GetWindowRect(hwnd, ctypes.byref(rect)):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "visible-board.png"
            ImageGrab.grab(
                (rect.left, rect.top, rect.right, rect.bottom), all_screens=True
            ).save(path)
            lines = p.recognize(path)
        if controls(lines):
            title = next(
                line for line in lines if line["text"].strip().lower() == "sales board"
            )
            point = wintypes.POINT(
                rect.left + int(p.pos(title["x"])) + 2,
                rect.top + int(p.pos(title["y"])) + 2,
            )
            user.WindowFromPoint.argtypes = [wintypes.POINT]
            user.WindowFromPoint.restype = wintypes.HWND
            if user.WindowFromPoint(point) == hwnd:
                user.SetCursorPos(point.x, point.y)
                if user.WindowFromPoint(point) == hwnd:
                    user.mouse_event(2, 0, 0, 0, 0)
                    user.mouse_event(4, 0, 0, 0, 0)
                    for _ in range(12):
                        if user.GetForegroundWindow() == hwnd:
                            return hwnd
                        time.sleep(0.05)
    return None


def apply(name, mods, rarity=""):
    error = "Открой Market → Buy в игре"
    focus_error = "Не удалось активировать окно Broken Oath"
    hwnd = focus_market_window()
    if not hwnd:
        return focus_error
    rect = wintypes.RECT()
    p.user.GetWindowRect(hwnd, ctypes.byref(rect))
    bounds = (rect.left, rect.top, rect.right, rect.bottom)

    def click(point):
        if p.user.GetForegroundWindow() != hwnd:
            return False
        x, y = point
        p.user.SetCursorPos(int(rect.left + x + 3), int(rect.top + y + 4))
        p.user.mouse_event(2, 0, 0, 0, 0)
        p.user.mouse_event(4, 0, 0, 0, 0)
        time.sleep(0.1)
        return True

    with TemporaryDirectory() as directory:
        path = Path(directory) / "market.png"

        def read():
            if p.user.GetForegroundWindow() != hwnd:
                return {}
            ImageGrab.grab(bounds, all_screens=True).save(path)
            return controls(p.recognize(path))

        # Move off the form so its help tooltip cannot cover the search button.
        p.user.SetCursorPos(rect.left + 12, rect.top + 16)
        time.sleep(0.2)
        fields = read()
        if not fields:
            return error if p.user.GetForegroundWindow() == hwnd else focus_error
        if not click(fields["clear"]):
            return focus_error
        fields = read()
        if not all(k in fields for k in ["name", "mods", "search"]):
            return error
        if rarity:
            if rarity not in fields or not click(fields[rarity]):
                return error
        for key, value in [("mods", mods), ("name", name)]:
            if value:
                if not click(fields[key]) or p.user.GetForegroundWindow() != hwnd:
                    return error
                if not type_text(value, hwnd):
                    return error
        # Check the editable row itself; autocomplete can repeat the same words below it.
        original = fields
        p.user.SetCursorPos(rect.left + 12, rect.top + 16)
        # Autocomplete inserts rows and pushes Search below its original position.
        time.sleep(0.2)
        fields = read()
        if not fields:
            return error if p.user.GetForegroundWindow() == hwnd else focus_error
        frame = ImageGrab.grab(bounds, all_screens=True)
        full_lines = None
        for key, value in [("name", name), ("mods", mods)]:
            if not value:
                continue
            x, y = original[key]
            right = (
                original["mods"][0] - 8 if key == "name" else original["search"][0] + 24
            )
            crop = frame.crop((x - 5, y - 5, right, y + 22))
            crop.resize((crop.width * 2, crop.height * 2)).save(path)
            actual = " ".join(line["text"] for line in p.recognize(path))
            expected = "".join(value.casefold().split())
            if "".join(actual.casefold().split()) == expected:
                continue
            # Cropping and upscaling occasionally confuses a digit or letter.
            # Accept an exact reading from the same input in the unscaled frame.
            if full_lines is None:
                frame.save(path)
                full_lines = p.recognize(path)
            if not any(
                abs(p.pos(line["x"]) - x) < 12
                and abs(p.pos(line["y"]) - y) < 10
                and "".join(line["text"].casefold().split()) == expected
                for line in full_lines
            ):
                return "Проверь текст полей рынка: автоматический поиск остановлен"
        if "search" not in fields or not click(fields["search"]):
            return error
    return ""
