# -*- coding: utf-8 -*-
"""Loai bo cac dong tu vung bi trung trong tung cap HSK (giu dong dau tien)."""
import re, sys

FILES = [
    "src/core/data/hsk/level1.ts",
    "src/core/data/hsk/level2.ts",
    "src/core/data/hsk/level3.ts",
    "src/core/data/hsk/level4.ts",
]

for f in FILES:
    src = open(f, encoding="utf-8").read()
    lines = src.split("\n")
    seen = set()
    out = []
    removed = []
    for ln in lines:
        m = re.match(r'\s*\["([^"]+)",\s*"', ln)
        if m:
            zh = m.group(1)
            if zh in seen:
                removed.append(zh)
                continue
            seen.add(zh)
        out.append(ln)
    open(f, "w", encoding="utf-8").write("\n".join(out))
    print("%s: removed %d %s" % (f, len(removed), removed))
