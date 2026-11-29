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
        tokens = line['text'].lower().split()
        xs, ys = line['x'], line['y']
        xs = xs if isinstance(xs, list) else [xs]
        ys = ys if isinstance(ys, list) else [ys]
        for token, x, y in zip(tokens, xs, ys):
            words.setdefault(token.strip(',.'), []).append((x, y))
    def first(token):
        return next(iter(words.get(token, [])), None)
    title, name, mods, clear = map(first, ('sales', 'name', 'mods', 'clear'))
    if not all((title, name, mods, clear)) or not any('name or base' in l['text'].lower() for l in lines):
        return None
    search = next((pos for pos in words.get('search', []) if pos[0] > clear[0] and abs(pos[1]-clear[1]) < 10), None)
    if search and title[1] < name[1] < clear[1] and abs(name[1]-mods[1]) < 12 and name[0] < mods[0] < search[0]:
        return [name, mods, search]


class Key(ctypes.Structure):
    _fields_ = [('vk',wintypes.WORD),('scan',wintypes.WORD),('flags',wintypes.DWORD),
                ('time',wintypes.DWORD),('extra',ctypes.c_size_t)]


class Mouse(ctypes.Structure):
    _fields_ = [('x',wintypes.LONG),('y',wintypes.LONG),('data',wintypes.DWORD),
                ('flags',wintypes.DWORD),('time',wintypes.DWORD),('extra',ctypes.c_size_t)]


class Payload(ctypes.Union):
    _fields_ = [('key',Key),('mouse',Mouse)]


class Input(ctypes.Structure):
    _fields_ = [('type',wintypes.DWORD),('payload',Payload)]


def type_text(text):
    events = [Input(1,Payload(key=Key(0,ord(ch),flag,0,0))) for ch in text for flag in (4,6)]
    if events and p.user.SendInput(len(events),(Input*len(events))(*events),ctypes.sizeof(Input)) != len(events):
        raise RuntimeError('Game text input failed')


def apply(name, mods):
    error='Открой Market → Buy в игре и очисти поля поиска'
    if not p.foreground_game():return error
    hwnd=p.user.GetForegroundWindow()
    rect=wintypes.RECT()
    p.user.GetWindowRect(hwnd,ctypes.byref(rect))
    with TemporaryDirectory() as directory:
        path=Path(directory)/'market.png'
        ImageGrab.grab((rect.left,rect.top,rect.right,rect.bottom),all_screens=True).save(path)
        fields=controls(p.recognize(path))
    if not fields:return error
    for (x,y),value in zip(fields,(name,mods,None)):
        if value=='':continue
        if p.user.GetForegroundWindow()!=hwnd:return error
        px,py=int(rect.left+x+3),int(rect.top+y+4)
        p.user.SetCursorPos(px,py)
        p.user.mouse_event(2,0,0,0,0);p.user.mouse_event(4,0,0,0,0)
        time.sleep(.08)
        if value is not None:
            if p.user.GetForegroundWindow()!=hwnd:return error
            type_text(value)
    return ''
