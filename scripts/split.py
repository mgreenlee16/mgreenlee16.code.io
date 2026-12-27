#!/usr/bin/env python3
"""Reads lessons from stdin, each starting with a line '=== track/slug', and writes content/track/slug.md."""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent / "content"
for part in re.split(r"^=== ", sys.stdin.read(), flags=re.M)[1:]:
    name, body = part.split("\n", 1); f = root / (name.strip() + ".md"); f.parent.mkdir(parents=True, exist_ok=True); f.write_text(body.strip() + "\n"); print(name, len(body))
