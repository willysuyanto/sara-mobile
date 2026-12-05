"""Generate native faces from the supplied variable fonts (requires fonttools)."""

from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'design' / 'fonts'
DESTINATION = ROOT / 'src' / 'theme' / 'assets' / 'fonts'
FACES = (
    ('Saira', 500, 'SairaMedium'),
    ('Saira', 600, 'SairaSemiBold'),
    ('SourceSans3', 400, 'SourceSans3Regular'),
    ('SourceSans3', 600, 'SourceSans3SemiBold'),
)

for source, weight, family in FACES:
    for italic in (False, True):
        suffix = '_italic' if italic else ''
        source_suffix = '-Italic' if italic else ''
        with TTFont(SOURCE / f'{source}{source_suffix}.ttf', recalcTimestamp=False) as variable:
            axes = {axis.axisTag: axis.defaultValue for axis in variable['fvar'].axes}
            axes['wght'] = weight
            font = instantiateVariableFont(variable, axes, inplace=False)
        postscript = f'{family}-Italic' if italic else family
        names = {1: family, 2: 'Italic' if italic else 'Regular', 4: postscript,
                 6: postscript, 16: family, 17: 'Italic' if italic else 'Regular'}
        for record in font['name'].names:
            if record.nameID in names:
                record.string = names[record.nameID].encode(record.getEncoding())
        font['OS/2'].usWeightClass = weight
        destination = DESTINATION / f'{family}{suffix}.ttf'
        font.save(destination)
        with TTFont(destination) as saved:
            assert 'fvar' not in saved, f'{destination}: still variable'
            assert saved['OS/2'].usWeightClass == weight
            assert saved['name'].getDebugName(6) == postscript

print(f'Prepared {len(FACES) * 2} native font faces.')
