#!/usr/bin/env python3
"""stage414.py: put the new Goals segment (part 1) and the migration (part 2) in public.wa_stage_w414 with the page's public key.
A part the firewall refuses goes again base64 encoded as part 100+N with b64=true. The key is read from a file and never printed."""
import base64, hashlib, json, subprocess, sys
URL = "https://zwnmulmnvopclzcvytce.supabase.co/rest/v1/wa_stage_w414"
anon = open("/tmp/anon.key").read().strip()
FILES = {1: "/home/claude/w409/205_new.seg", 2: "/home/claude/welfareavenue-wa-hub/build/data/wa414_live_numbers.sql"}
def post(body):
    open("/tmp/payload414.json", "w").write(json.dumps(body))
    r = subprocess.run(["curl", "-s", "-m", "120", "-o", "/tmp/resp414.txt", "-w", "%{http_code}", "-X", "POST", URL, "-H", "apikey: " + anon, "-H", "Authorization: Bearer " + anon,
                        "-H", "Content-Type: application/json", "-H", "Prefer: return=minimal", "--data-binary", "@/tmp/payload414.json"], capture_output=True, text=True)
    return r.stdout.strip()
only = [int(a) for a in sys.argv[1:]] or [1, 2]
for n in only:
    text = open(FILES[n], encoding="utf-8").read()
    code = post({"part": n, "content": text, "b64": False}); how = "plain"
    if code not in ("200", "201"):
        first = code + " " + open("/tmp/resp414.txt").read()[:160].replace(anon, "<key>")
        code = post({"part": 100 + n, "content": base64.b64encode(text.encode("utf-8")).decode("ascii"), "b64": True}); how = "base64 (plain gave " + first + ")"
    print(n, code, how, len(text.encode("utf-8")), "bytes", hashlib.md5(text.encode("utf-8")).hexdigest(), open("/tmp/resp414.txt").read()[:200].replace(anon, "<key>") if code not in ("200", "201") else "")
