#!/usr/bin/env python3
"""Assemble build/parts378/*.js into build/src/378_wave378.seg (non-ASCII escaped)."""
import os
D = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(D, "a_today.js"), encoding="utf8").read()
out = "".join(ch if ord(ch) < 128 else "\\u%04x" % ord(ch) for ch in src)
open(os.path.join(D, "..", "src", "378_wave378.seg"), "w").write(out)
print("378_wave378.seg", len(out), "bytes")
