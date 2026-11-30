"""Reserve a middle-button drag only when it starts inside the visible farm HUD."""

import ctypes
from ctypes import wintypes

window = 0


def watch(emit):
    user = ctypes.windll.user32
    callback_type = ctypes.WINFUNCTYPE(
        ctypes.c_ssize_t, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM
    )
    user.CallNextHookEx.restype = ctypes.c_ssize_t
    user.SetWindowsHookExW.restype = wintypes.HANDLE
    dragging = False

    @callback_type
    def mouse(code, msg, data):
        nonlocal dragging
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
