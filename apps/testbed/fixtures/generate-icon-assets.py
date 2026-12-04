"""Original Apache-2.0 QA artwork. One-off generation, not a build dependency.
Run only in an ephemeral tooling container: Pillow 11.2.1 / fontTools 4.58.5.
No third-party glyph or image is read. Output files are committed QA fixtures.
"""
from pathlib import Path
from PIL import Image, ImageDraw
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

destination = Path('/source/apps/testbed/src/icon-assets')
destination.mkdir(parents=True, exist_ok=True)
image = Image.new('RGBA', (24, 16), (0, 0, 0, 0))
ImageDraw.Draw(image).polygon([(1, 8), (7, 14), (22, 1), (23, 3), (7, 16), (0, 10)], fill=(23, 44, 70, 255))
image.save(destination / 'original.png')
image.save(destination / 'original.webp', lossless=True, exact=True)

builder = FontBuilder(1000, isTTF=True)
builder.setupGlyphOrder(['.notdef', 'mark'])
builder.setupCharacterMap({65: 'mark'})
empty = TTGlyphPen(None)
pen = TTGlyphPen(None)
pen.moveTo((80, 450))
for point in [(300, 180), (900, 850), (820, 920), (300, 350), (150, 520)]:
    pen.lineTo(point)
pen.closePath()
builder.setupGlyf({'.notdef': empty.glyph(), 'mark': pen.glyph()})
builder.setupHorizontalMetrics({'.notdef': (1000, 0), 'mark': (1000, 0)})
builder.setupHorizontalHeader(ascent=1000, descent=0)
builder.setupNameTable({'familyName': 'AUR QA Original', 'styleName': 'Regular', 'uniqueFontIdentifier': 'AUR-QA-Original-1', 'fullName': 'AUR QA Original', 'psName': 'AURQAOriginal', 'version': 'Version 1.0', 'licenseDescription': 'Original AUR QA glyph, Apache-2.0.'})
builder.setupOS2(sTypoAscender=1000, sTypoDescender=0, usWinAscent=1000, usWinDescent=0)
builder.setupPost()
builder.setupMaxp()
builder.font['head'].created = builder.font['head'].modified = 3800000000
builder.font.recalcTimestamp = False
builder.save(destination / 'original.ttf')
