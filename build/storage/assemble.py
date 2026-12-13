#!/usr/bin/env python3
"""Bundle Storage's local QR libraries, styles and controller into the Hub build."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
parts = ['/* Storage: shared inventory and QR labels. */\n']
for name in ['vendor/qrcode.min.js', 'vendor/jsQR-1.4.0.js', 'model.js', 'drafts.js', 'labels.js']:
    parts.append((HERE / name).read_text() + '\n;\n')
parts.append('(function(){ var style=document.createElement("style");style.id="wa-storage-css";style.textContent=' + json.dumps((HERE/'storage.css').read_text()) + ';document.head.appendChild(style);})();\n')
parts.append('window.WA_STORAGE_TEMPLATE=' + json.dumps((HERE/'storage.html').read_text()) + ';\n')
parts.append((HERE/'ui.js').read_text())
target = HERE.parent / 'src/storage_inventory.seg'
target.write_text(''.join(parts).replace('</script','<\\/script').encode('ascii','backslashreplace').decode('ascii'))
print(target.name,target.stat().st_size,'bytes')
