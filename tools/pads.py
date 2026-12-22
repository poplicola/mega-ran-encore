"""Render short, original kick and rim sounds for the second player."""
from pathlib import Path
import math,random,subprocess,struct
out=Path('Pads-render')
out.mkdir()
for high in [False,True]:
    rng=random.Random(410)
    frames=[]
    old=0
    for i in range(9600):
        t=i/48000
        n=rng.uniform(-1,1)
        if high:
            v=(.38*math.sin(2*math.pi*343*t)+.15*math.sin(2*math.pi*867*t)+.28*(n-old))*math.exp(-31*t)
        else:
            v=.62*math.sin(2*math.pi*(71*t+1.65*(1-math.exp(-83*t))))*math.exp(-19*t)+.21*n*math.exp(-285*t)
        old=n
        frames.append(int(max(-1,min(1,v*min(1,t*2000,(.2-t)*220)))*32760))
    for ext in ['.ogg','.mp3']:
        codec=['-ac','2','-c:a','vorbis','-strict','experimental'] if ext=='.ogg' else ['-c:a','libmp3lame']
        subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar','48000','-ac','1','-i','pipe:0',*codec,'-b:a','128k',str(out/(('rim' if high else 'kick')+ext))],input=struct.pack('<9600h',*frames),check=True)
