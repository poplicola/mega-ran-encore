"""Cut two matching excerpts for independent review. Only share the judge folder."""
import argparse
import json
from pathlib import Path
import secrets
import shutil
import subprocess


def run(*args):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', *map(str, args)], check=True)


def duration(path):
    return float(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'csv=p=0', str(path)], text=True))


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('out', type=Path, help='Fresh directory for one comparison')
    ap.add_argument('one', type=Path)
    ap.add_argument('start_one', type=float)
    ap.add_argument('two', type=Path)
    ap.add_argument('start_two', type=float)
    ap.add_argument('--seconds', type=float, default=5)
    media = ap.add_mutually_exclusive_group()
    media.add_argument('--both', action='store_true', help='Compare matched picture and sound together')
    media.add_argument('--sound', action='store_true', help='Compare audio alone at equal loudness')
    args = ap.parse_args()
    pairs = [(args.one, args.start_one), (args.two, args.start_two)]
    if not all(shutil.which(t) for t in ('ffmpeg', 'ffprobe')):
        ap.error('Install FFmpeg and ffprobe first')
    if args.seconds < 1:
        ap.error('Choose at least one second')
    for path, offset in pairs:
        if not path.is_file() or offset < 0 or duration(path) < offset + args.seconds - .03:
            ap.error(f'Check the excerpt boundaries for {path}')
    if secrets.choice((False, True)):
        pairs.reverse()
    root = args.out
    root.mkdir(parents=True, exist_ok=False)
    judge = root / 'judge'
    judge.mkdir()
    labels = {}
    for letter, (path, offset) in zip('AB', pairs):
        opts = ['-ss', offset, '-i', path, '-t', args.seconds,
                '-map_metadata', '-1', '-map_chapters', '-1']
        if args.sound or args.both:
            output = judge / (letter+'.wav')
            run(*opts, '-vn', '-af', 'loudnorm=I=-18:LRA=8:TP=-2',
                '-ar', 24000, '-ac', 1, output)
        if not args.sound:
            output = judge / (letter+'.mp4')
            audio = ['-af', 'loudnorm=I=-18:LRA=8:TP=-2', '-ar', 48000, '-ac', 2, '-c:a', 'aac', '-b:a', '192k'] if args.both else ['-an']
            run(*opts, *audio, '-vf',
                'fps=30,scale=640:480:force_original_aspect_ratio=decrease,'
                'pad=640:480:(ow-iw)/2:(oh-ih)/2,setsar=1',
                '-c:v', 'libx264', '-crf', 16, '-pix_fmt', 'yuv420p', output)
            run('-i', output, '-vf',
                f'fps={15/args.seconds:.6f},scale=192:144,tile=5x3',
                '-frames:v', 1, judge / (letter+'.jpg'))
        measured = duration(output)
        if abs(measured-args.seconds) > .09:
            raise ValueError(f'{letter} duration mismatch. Discard this pair.')
        labels[letter] = dict(source=str(path), start=offset, seconds=measured)
    (root/'key.json').write_text(json.dumps(labels, indent=2)+'\n')
    print('Give the independent reviewer only', judge)


if __name__ == '__main__':
    main()
