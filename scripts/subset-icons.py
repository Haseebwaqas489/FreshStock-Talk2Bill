"""Rebuild src/assets/material-symbols-subset.woff2 with only the icons used in src/.

Run after adding a new <Icon name="..."> :  pip install fonttools brotli  then  python scripts/subset-icons.py
"""
import glob
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'node_modules/material-symbols/material-symbols-outlined.woff2'
OUT = ROOT / 'src/assets/material-symbols-subset.woff2'
# icons picked at runtime (not written as name="...")
EXTRA = {'stop', 'mic', 'check', 'error', 'help', 'block', 'add_circle', 'keyboard_return', 'check_circle', 'info', 'inventory_2', 'delete'}

names = set(EXTRA)
for f in glob.glob(str(ROOT / 'src/**/*.js*'), recursive=True):
    s = Path(f).read_text(encoding='utf-8')
    names |= set(re.findall(r'\b(?:name|icon)="([a-z0-9_]+)"', s))
    names |= set(re.findall(r"\bicon: '([a-z0-9_]+)'", s))
    names |= set(re.findall(r":\s*'([a-z_]+)',", s)) if f.endswith('catImages.js') else set()

font = TTFont(SRC)
order = set(font.getGlyphOrder())
glyphs = [n for n in names if n in order] + [n + '.fill' for n in names if n + '.fill' in order]
chars = [c for c in font.getBestCmap() if chr(c) in 'abcdefghijklmnopqrstuvwxyz0123456789_']
print('unknown icon names:', sorted(n for n in names if n not in order))

opts = subset.Options()
opts.layout_features = ['*']
opts.layout_closure = False
opts.glyph_names = True
opts.notdef_outline = True
opts.hinting = False
opts.name_IDs = ['*']
opts.flavor = 'woff2'
sub = subset.Subsetter(opts)
sub.populate(glyphs=glyphs, unicodes=chars)
sub.subset(font)
font.flavor = 'woff2'
font.save(OUT)
print(f'{len(names)} icons -> {OUT.name} ({OUT.stat().st_size // 1024} KB)')
