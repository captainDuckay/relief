"""Writes the description of a monitor that does not exist, for a machine without one. usage: edid.py <file>

It is an HDMI monitor with 2560x1600 at 60 Hz, the size the scenes are scored at, and 3840x2160 at 30 Hz.
"""

import sys


def timing(clock, w, wblank, wfront, wsync, h, hblank, hfront, hsync, mm=(597, 373)):
    """One mode: the clock in units of 10 kHz, then sizes in pixels and lines."""
    return bytes(
        [
            *(clock & 255, clock >> 8),
            *(w & 255, wblank & 255, (w >> 8) << 4 | wblank >> 8),
            *(h & 255, hblank & 255, (h >> 8) << 4 | hblank >> 8),
            *(wfront & 255, wsync & 255, (hfront & 15) << 4 | hsync & 15),
            (wfront >> 8) << 6 | (wsync >> 8) << 4 | (hfront >> 4) << 2 | hsync >> 4,
            *(mm[0] & 255, mm[1] & 255, (mm[0] >> 8) << 4 | mm[1] >> 8, 0, 0, 0x1A),
        ]
    )


def block(data):
    data = data.ljust(127, b"\0")
    return data + bytes([-sum(data) & 255])


r, l, f = (ord(c) - 64 for c in "RLF")
maker = r << 10 | l << 5 | f
base = bytes([0, *[255] * 6, 0, maker >> 8, maker & 255, 1, 0, 0, 0, 0, 0, 1, 36, 1, 3])
base += bytes([0x80, 60, 37, 120, 0x0E])  # digital, 60 by 37 cm, gamma 2.2, sRGB, the first mode is the best
base += bytes([0xEE, 0x91, 0xA3, 0x54, 0x4C, 0x99, 0x26, 0x0F, 0x50, 0x54])  # the colours of sRGB
base += bytes([0, 0, 0]) + b"\1\1" * 8
base += timing(26850, 2560, 160, 48, 32, 1600, 46, 3, 6)
base += timing(29700, 3840, 560, 176, 88, 2160, 90, 8, 10)
base += bytes([0, 0, 0, 0xFC, 0]) + b"Relief test\n "
base += bytes([0, 0, 0, 0xFD, 0, 24, 75, 30, 120, 30, 0, 10]) + b" " * 6
base += bytes([1])
video = bytes([0x41, 0x10])  # 1080p, which every such monitor has to know
hdmi = bytes([0x67, 0x03, 0x0C, 0x00, 0x10, 0x00, 0x00, 60])  # HDMI, with clocks up to 300 MHz
more = bytes([2, 3, 4 + len(video + hdmi), 0]) + video + hdmi
with open(sys.argv[1], "wb") as out:
    out.write(block(base) + block(more))
