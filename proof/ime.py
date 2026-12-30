# ime.py keys a b shift+return ... | front <title part> | info | shot <file>
import ctypes, sys, time, subprocess
from ctypes import wintypes as w
u = ctypes.WinDLL("user32", use_last_error=True); k = ctypes.WinDLL("kernel32")
VK = {"return": 0x0D, "space": 0x20, "delete": 0x08, "escape": 0x1B, "hangul": 0x15, "shift": 0x10, "ctrl": 0x11, "alt": 0x12, "kana": 0xF2}
class KI(ctypes.Structure): _fields_ = [("vk", w.WORD), ("scan", w.WORD), ("flags", w.DWORD), ("time", w.DWORD), ("extra", ctypes.c_size_t)]
class MI(ctypes.Structure): _fields_ = [("dx", w.LONG), ("dy", w.LONG), ("data", w.DWORD), ("flags", w.DWORD), ("time", w.DWORD), ("extra", ctypes.c_size_t)]
class U(ctypes.Union): _fields_ = [("ki", KI), ("mi", MI)]
class IN(ctypes.Structure): _anonymous_ = ("u",); _fields_ = [("type", w.DWORD), ("u", U)]
def send(vk, up):
    i = IN(type=1); i.ki = KI(vk, u.MapVirtualKeyW(vk, 0), 2 if up else 0, 0, 0)
    if u.SendInput(1, ctypes.byref(i), ctypes.sizeof(IN)) != 1: print("SendInput failed", ctypes.get_last_error())
def title(h): b = ctypes.create_unicode_buffer(300); u.GetWindowTextW(h, b, 300); return b.value
a = sys.argv[1:]
if a[0] == "keys":
    for t in a[1:]:
        p = t.split("+"); c = [VK.get(x) or ord(x.upper()) for x in p]
        for v in c: send(v, False); time.sleep(.025)
        for v in reversed(c): send(v, True); time.sleep(.025)
        time.sleep(.06)
elif a[0] == "front":
    f = []
    @ctypes.WINFUNCTYPE(w.BOOL, w.HWND, w.LPARAM)
    def cb(h, l):
        if u.IsWindowVisible(h) and a[1].lower() in title(h).lower(): f.append(h)
        return True
    u.EnumWindows(cb, 0)
    if f: send(0x12, False); u.SetForegroundWindow(f[0]); send(0x12, True); time.sleep(.5)
    print("front", len(f), ascii(title(u.GetForegroundWindow())))
elif a[0] == "info":
    h = u.GetForegroundWindow(); u.GetKeyboardLayout.restype = ctypes.c_size_t
    s = w.DWORD(); k.ProcessIdToSessionId(k.GetCurrentProcessId(), ctypes.byref(s))
    print("session", s.value, "console", k.WTSGetActiveConsoleSessionId(), "fg", ascii(title(h)), "hkl", hex(u.GetKeyboardLayout(u.GetWindowThreadProcessId(h, None))))
