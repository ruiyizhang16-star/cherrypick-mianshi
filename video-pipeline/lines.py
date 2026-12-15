#!/usr/bin/env python3
"""Print the lines to record (or paste into a digital-human tool), in order."""
import json, sys
for p in sys.argv[1:]:
    ep = json.load(open(p, encoding="utf-8")); n = 0
    print(f"=== {ep['id']} {ep['title']} ===")
    for s in ep["shots"]:
        if s.get("line") and s["type"] in ("face", "chat"):
            n += 1; print(f"{n:2d}. [{s.get('role','我')}] {s['line']}")
    print()
