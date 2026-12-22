"""Homecoming • an arrangement of the original in-game stems at 100 BPM."""
import subprocess
import numpy as np
from scipy import signal
from pathlib import Path
R=44100
B=26460 # .6 s
tracks=Path(__file__).resolve().parents[1]/'media/audio'
output=Path('Homecoming-render')
output.mkdir()
rng=np.random.default_rng(2012)
def read(n):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(tracks/(n+'.ogg')),'-ac','2','-ar','44100','-f','f32le','-']),dtype='<f4').reshape(-1,2).astype('d')
def smooth(x,r=140):
 x=x.copy()
 a=np.linspace(0,1,r)[:,None]
 x[:r]*=a;x[-r:]*=1-a
 return x
def tone(x,hz,kind='lowpass'):
 return signal.sosfilt(signal.butter(3,hz,kind,fs=R,output='sos'),x,axis=0)
def sample(n,bpm,bar,bars):
 a=read(n)
 start=round((bar*4*60/bpm+(.023 if n=='laserZone' else 0))*R)
 size=round(bars*4*60/bpm*R)
 # Record-speed cuts. No phase-vocoder smear on drums or square waves.
 x=signal.resample_poly(a[start:start+size],bpm,100,axis=0)[:B*bars*4]
 x=x*(.155/(np.mean(x**2)**.5))
 return smooth(x)
def swing(x,pos,duration=1,rep=2):
 i=round(pos*B);n=round(B*duration/rep)
 x[i:i+n*rep]=np.tile(smooth(x[i:i+n],250),(rep,1))
def stop(x,beats=1):
 d=round(beats*B);u=np.arange(d)/d
 at=(d*(u-.47*u**2)).astype(int)
 x[-d:]=x[-d:][at]*(1-u[:,None])**.5
def fx(name,at,gain=.15,rate=1):
 x=read(name)
 x=signal.resample_poly(x,100,round(rate*100),axis=0)
 i=round(at*B);x=x[:len(mix)-i]
 mix[i:i+len(x)]+=smooth(x,90)*gain/max(.01,np.max(abs(x)))
def delay(x,i,beats,gain=.3):
 s=x[round(B*(i-beats)):round(B*i)].copy()
 for n in range(1,6):
  k=round(B*(i+(n-1)*beats))
  a=s[:len(x)-k]
  if k>=len(x):break
  x[k:k+len(a)]+=tone(a,3900)*gain*(.56**(n-1))*np.array([1,.42] if n%2 else [.42,1])
intro=sample('splash',100,0,4)
for b in range(8):
 intro[b*B:(b+1)*B]=tone(intro[b*B:(b+1)*B],650*(1.38**b))
swing(intro,15,1,2)
fly=sample('8bitFly',100,4,4)
swing(fly,14,1,2);swing(fly,15,1,4)
smoke=sample('smokeman',115,8,4)
stop(smoke,.95)
mirror=sample('mirrorZone',98,4,8)
swing(mirror,15,1,2);swing(mirror,31,1,4)
laser=sample('laserZone',93,4,4)
swing(laser,15,1,2)
shadow=sample('shadowArena',98,4,4)
swing(shadow,14,1,2);stop(shadow,.98)
outro=sample('splash',100,16,8)
swing(outro,15,1,2)
take=sample('8bitFly',100,0,1)
mix=np.vstack([intro,fly,smoke,mirror,laser,shadow,outro,take,np.zeros((2*B,2))])
for beat in [16,32,48,80,96,112,144]:
 delay(mix,beat,.75,.22)
 # A short rush into each new deck.
 m=B*2;t=np.arange(m)/m
 wash=tone(rng.normal(size=(m,2)),3500)
 wash=tone(wash,1600,'highpass')*t[:,None]**4
 mix[beat*B-m:beat*B]+=smooth(wash,300)*.23
# Borrow the game's four-note firing sequence and menu sounds as percussion.
fx('menuSelect',0,.20);fx('ranSingleJump',7.5,.12)
for i,n in enumerate('ABCD'):fx('fireball'+n,28+i*.75,.21)
fx('teleporterActivated',47,.15)
fx('ranDoubleJump',79,.14)
fx('gameItem',111,.14);fx('powerUp',143,.12);fx('menuSelect',147.5,.13)
stop(mix[:-2*B],2)
delay(mix,148,.5,.5)
mix[-B*2:]*=np.linspace(1,0,2*B)[:,None]
mix=tone(mix,28,'highpass')
mix=.944*np.tanh(mix*1.7)
for fmt,codec in [('mp3',['-c:a','libmp3lame','-b:a','192k']),('ogg',['-c:a','vorbis','-strict','experimental','-b:a','192k'])]:
 subprocess.run(['ffmpeg','-nostdin','-v','error','-n','-f','f32le','-ar',str(R),'-ac','2','-i','-',*codec,'-metadata','title=Homecoming (Encore Mix)','-metadata','album=Language Arts • Encore',str(output/('homecoming.'+fmt))],input=mix.astype('<f4').tobytes(),check=True)
print('seconds',len(mix)/R,'peak',np.max(abs(mix)),'rms',np.mean(mix**2)**.5)
