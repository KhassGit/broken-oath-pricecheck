"""Reserve a middle-button drag only when it starts inside the visible farm HUD."""

import ctypes
from ctypes import wintypes

window = 0
price_window = 0


def set_price_window(hwnd):
    global price_window
    if hwnd == price_window:
        return
    # DWMWA_TRANSITIONS_FORCEDISABLED: skip the compositor fade for the search window.
    target = hwnd or price_window
    disabled = wintypes.BOOL(bool(hwnd))
    ctypes.windll.dwmapi.DwmSetWindowAttribute(
        wintypes.HWND(target), 3, ctypes.byref(disabled), ctypes.sizeof(disabled)
    )
    price_window = hwnd


def watch(emit):
    user = ctypes.windll.user32
    callback_type = ctypes.WINFUNCTYPE(
        ctypes.c_ssize_t, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM
    )
    user.CallNextHookEx.restype = ctypes.c_ssize_t
    user.SetWindowsHookExW.restype = wintypes.HANDLE
    user.WindowFromPoint.argtypes = [wintypes.POINT]
    user.WindowFromPoint.restype = wintypes.HWND
    user.GetAncestor.argtypes = [wintypes.HWND, wintypes.UINT]
    user.GetAncestor.restype = wintypes.HWND
    user.GetWindowTextW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
    dragging = False

    @callback_type
    def mouse(code, msg, data):
        nonlocal dragging
        if (
            code == 0
            and msg == 0x201
            and price_window
            and user.IsWindowVisible(price_window)
        ):
            point = ctypes.cast(data, ctypes.POINTER(wintypes.POINT)).contents
            target = user.GetAncestor(user.WindowFromPoint(point), 2)
            title = ctypes.create_unicode_buffer(128)
            if (
                target
                and target != price_window
                and user.GetWindowTextW(target, title, len(title))
                and title.value.strip().casefold() == "broken oath"
            ):
                # Queue SW_HIDE on the native window thread before Electron handles blur.
                user.ShowWindowAsync(wintypes.HWND(price_window), 0)
                user.PostMessageW(wintypes.HWND(price_window), 0x8061, 0, 0)
        if code == 0 and msg in (0x207, 0x208):
            point = ctypes.cast(data, ctypes.POINTER(wintypes.POINT)).contents
            rect = wintypes.RECT()
            if msg == 0x207 and window and user.IsWindowVisible(window):
                user.GetWindowRect(window, ctypes.byref(rect))
                dragging = (
                    rect.left <= point.x < rect.right
                    and rect.top <= point.y < rect.bottom
                )
                if dragging:
                    emit("hud-drag", down=True, x=point.x, y=point.y)
                    return 1
            if msg == 0x208 and dragging:
                dragging = False
                emit("hud-drag", down=False, x=point.x, y=point.y)
                return 1
        return user.CallNextHookEx(None, code, msg, wintypes.LPARAM(data))

    hook = user.SetWindowsHookExW(14, mouse, None, 0)
    if hook:
        msg = wintypes.MSG()
        while user.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
            user.DispatchMessageW(ctypes.byref(msg))
