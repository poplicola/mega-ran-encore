"""Sample the actual in-game audio at 160 points for the Sound Room seek bar."""
import subprocess, array, json, math
from pathlib import Path
base = Path(__file__).resolve().parents[1]
tracks = {}
lengths = {}
for name in ('splash','8bitFly','smokeman','mirrorZone','laserZone','shadowArena','nightshift','homecoming'):
    path=base/'media/audio'/(name+'.mp3')
    if not path.exists():continue
    samples=array.array('h',subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','s16le','-ac','1','-ar','4000','-']))
    lengths[name]=round(len(samples)/4000,3)
    chunks=[samples[i*len(samples)//160:(i+1)*len(samples)//160] for i in range(160)]
    rms=[math.sqrt(sum(x*x for x in a)/len(a)) for a in chunks]
    avg=sum(rms)/len(rms)
    tracks[name]=[max(1,min(20,round(11*(v/avg)**2))) for v in rms]
(base/'lib/game/waves.js').write_text('window.TrackWaves='+json.dumps(tracks,separators=(',',':'))+';\nwindow.TrackLengths='+json.dumps(lengths,separators=(',',':'))+';\n')
print(list(tracks))
