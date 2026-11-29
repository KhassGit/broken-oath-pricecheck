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
    title=next((l for l in lines if l['text'].strip().lower()=='sales board'),None)
    save=next((l for l in lines if l['text'].strip().lower()=='save search'),None)
    if not title or not save:return {}
    left,bottom=p.pos(save['x']),p.pos(save['y'])
    top=p.pos(title['y'])
    def near(token,test):
        return next((pt for pt in words.get(token,[]) if test(*pt)),None)
    clear=near('clear',lambda x,y:x>left and 0<bottom-y<(bottom-top)*0.13)
    if not clear:return {}
    search=near('search',lambda x,y:x>clear[0] and abs(y-clear[1])<10)
    if not search:return {}
    fields={'clear':clear,'search':search}
    for key,phrase in [('name','name or base'),('mods','mods,')]:
        row=next((l for l in lines if phrase in l['text'].lower() and top<p.pos(l['y'])<clear[1] and p.pos(l['x'])<clear[0]),None)
        if row:fields[key]=(p.pos(row['x']),p.pos(row['y']))
    any_rarity=near('rarity',lambda x,y:left<=x<clear[0] and top<y<clear[1])
    if not any_rarity:return {}
    for key in ['magic','rare','unique']:
        pt=near(key,lambda x,y:any_rarity[0]<x<search[0] and abs(y-any_rarity[1])<12)
        if pt:fields[key]=pt
    return fields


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


def apply(name, mods, rarity=''):
    error='Открой Market → Buy в игре'
    if not p.foreground_game():return error
    hwnd=p.user.GetForegroundWindow()
    rect=wintypes.RECT()
    p.user.GetWindowRect(hwnd,ctypes.byref(rect))
    bounds=(rect.left,rect.top,rect.right,rect.bottom)
    def click(point):
        if p.user.GetForegroundWindow()!=hwnd:return False
        x,y=point
        p.user.SetCursorPos(int(rect.left+x+3),int(rect.top+y+4))
        p.user.mouse_event(2,0,0,0,0);p.user.mouse_event(4,0,0,0,0)
        time.sleep(.1)
        return True
    with TemporaryDirectory() as directory:
        path=Path(directory)/'market.png'
        def read():
            if p.user.GetForegroundWindow()!=hwnd:return {}
            ImageGrab.grab(bounds,all_screens=True).save(path)
            return controls(p.recognize(path))
        # Move off the form so its help tooltip cannot cover the search button.
        p.user.SetCursorPos(rect.left+12,rect.top+16)
        time.sleep(.2)
        fields=read()
        if not fields:return error
        if not click(fields['clear']):return error
        fields=read()
        if not all(k in fields for k in ['name','mods','search']):return error
        if rarity:
            if rarity not in fields or not click(fields[rarity]):return error
        for key,value in [('mods',mods),('name',name)]:
            if value:
                if not click(fields[key]) or p.user.GetForegroundWindow()!=hwnd:return error
                type_text(value)
        # Autocomplete inserts rows and pushes Search below its original position.
        time.sleep(.2)
        fields=read()
        if 'search' not in fields or not click(fields['search']):return error
    return ''
