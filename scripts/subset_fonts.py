#!/usr/bin/env python3
"""Split each full web font in src/fonts-full/ into two files in src/fonts/.

  <name>.core.woff2  Basic Latin, Turkish letters and the punctuation the site
                     sets. Every page downloads these.
  <name>.ext.woff2   Every other character the full font has. A browser only
                     fetches it when a page (or a form field) contains one,
                     because the @font-face rules in src/styles.css carry
                     matching unicode-range values.

Outlines, metrics, hinting and kerning are untouched, so text set in the core
characters looks exactly as it does with the full file. Optional OpenType
features the stylesheet never turns on (stylistic sets, fractions, ...) are
left out; add the tag to FEATURES before using a new one in CSS.

/assets/fonts/ is served immutable for a year, so if a file's content changes,
rename it here, in styles.css and in the preloads in site.mjs.

Not part of the build. Run it by hand after changing a font or CORE:
  pip install fonttools brotli && python3 scripts/subset_fonts.py
It prints the unicode-range values styles.css has to carry.
"""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FULL = ROOT / 'src' / 'fonts-full'
OUT = ROOT / 'src' / 'fonts'

# U+0300 and U+0301 sit with the base letters so a decomposed accent still finds
# both halves in one file; U+000D is there so a stray CR never fetches ext.
CORE = {0x0D, 0x300, 0x301} | set(range(0x20, 0x7F)) | {
    ord(c) for c in '\u00a0©«®°·»×ÂâÇçĞğİıÎîÖöŞşÛûÜü–—‘’“”•…‹›™←↑→↓'
}
FEATURES = ['ccmp', 'locl', 'mark', 'mkmk', 'kern', 'liga', 'clig', 'calt', 'rlig', 'tnum']


def css_range(codepoints):
    runs = []
    for cp in sorted(codepoints):
        if runs and cp == runs[-1][1] + 1:
            runs[-1][1] = cp
        else:
            runs.append([cp, cp])
    return ', '.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in runs)


def write(source, target, codepoints):
    options = subset.Options()
    options.layout_features = FEATURES
    options.name_IDs = ['*']
    options.notdef_outline = True
    options.flavor = 'woff2'
    font = TTFont(source, recalcTimestamp=False)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)
    font.flavor = 'woff2'
    font.save(target)


def main():
    ranges = {}
    for source in sorted(FULL.glob('*.woff2')):
        available = set(TTFont(source).getBestCmap())
        core, ext = available & CORE, available - CORE
        write(source, OUT / f'{source.stem}.core.woff2', core)
        write(source, OUT / f'{source.stem}.ext.woff2', ext)
        ranges.setdefault((css_range(core), css_range(ext)), []).append(source.stem)
        sizes = [p.stat().st_size for p in (source, OUT / f'{source.stem}.core.woff2', OUT / f'{source.stem}.ext.woff2')]
        print(f'{source.stem}: full {sizes[0]} -> core {sizes[1]}, ext {sizes[2]}')
    for (core, ext), names in ranges.items():
        print(f"\n{', '.join(names)}\n  core: {core}\n  ext:  {ext}")


if __name__ == '__main__':
    main()
