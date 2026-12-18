"""Rebuild the small display face with FontTools and Brotli (fonttools[woff])."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

fonts = Path(__file__).resolve().parents[1] / 'src/assets/fonts'
font = TTFont(fonts / 'Pacifico-Regular.woff2')
options = subset.Options()
options.layout_features = ['*']
options.name_IDs = ['*']
options.name_languages = ['*']
options.name_legacy = True
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=subset.parse_unicodes(
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,'
    'U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
))
subsetter.subset(font)
for entry in font['name'].names:
    if entry.nameID in {1, 3, 4, 6, 16}:
        entry.string = entry.toUnicode().replace('Pacifico', 'StudioScriptLatin').encode(entry.getEncoding())
font.recalcTimestamp = False
font.save(fonts / 'Studio-Script-Latin.woff2')
