"""Build a portable listening sleeve beside the offline game."""
import base64, json, sys
from pathlib import Path
tools = Path(__file__).resolve().parent
media = tools.parent/'media'
def uri(path, kind):
    return 'data:'+kind+';base64,'+base64.b64encode(path.read_bytes()).decode()
s = (tools/'records/sleeve.html').read_text()
songs = []
for n, (title, who, color, name) in enumerate([
    ('Steam Heat', 'Smoke Man', '#ff9956', 'Smoke'),
    ('Return Serve', 'Mirror Man', '#64e8ce', 'Mirror'),
    ('Afterimage', 'Laser Man', '#ff86ad', 'Laser'),
    ('Last Word', 'Shadow Fist', '#beacff', 'Shadowfist')], 1):
    f = tools/f'records/{n}.wav'
    raw = f.read_bytes()
    assert len(raw)==307292 and raw[-48:-44]==b'mrBT' and raw[-40]==1 and raw[-39]==n
    songs.append(dict(title=title, who=who, color=color, score=sum(raw[-38:-36]),
        portrait=uri(media/f'Portrait_{name}.png','image/png'), audio=uri(f,'audio/wav'),
        code=raw[-40:].hex()))
for key in ('barlowcondensed','silkscreen'):
    s=s.replace('@'+key+'@',uri(next((media/'type').glob(key+'-*.ttf')),'font/ttf'))
licenses='\n'.join(f.read_text() for f in (media/'type').glob('*.txt'))
s=s.replace('@licenses@',licenses).replace('@songs@',json.dumps(songs))
with Path(sys.argv[1]).open('x') as out:out.write(s)
