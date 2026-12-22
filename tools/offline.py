"""Build one self-contained HTML file from the playable Impact dependency tree."""
from pathlib import Path
import argparse, re, mimetypes, json, base64

root = Path(__file__).resolve().parents[1]
def text(name):
    return (root/name).read_text(encoding="utf-8-sig")

def uri(name):
    data = base64.b64encode((root/name).read_bytes()).decode()
    return 'data:'+mimetypes.guess_type(name)[0]+';base64,'+data

def bundle():
    modules = {}
    def walk(module):
        if module == 'dom.ready' or module in modules:
            return
        code = text('lib/'+module.replace('.','/')+'.js')
        modules[module] = code
        deps = re.search(r'\.requires\s*\((.*?)\)\s*\.defines',code,re.S)
        if deps:
            for dep in re.findall(r"""['"]([\w.-]+)['"]""",deps[1]):
                walk(dep)
    walk('impact.impact')
    walk('game.main')
    # Keep the loader's path-based caching and module resolution intact.
    modules['impact.image']=modules['impact.image'].replace(
        'ig.prefix + this.path + ig.nocache','window.packAssets[this.path]')
    modules['impact.sound']=modules['impact.sound'].replace(
        'ig.prefix + path.replace(/[^\\.]+$/, this.format.ext) + ig.nocache',
        'window.packAssets[path.replace(/[^.]+$/, this.format.ext)]')
    modules['impact.sound']=modules['impact.sound'].replace(
        '[ig.Sound.FORMAT.OGG, ig.Sound.FORMAT.MP3]', '[ig.Sound.FORMAT.MP3]')
    assert 'var realPath = ig.prefix' not in modules['impact.sound']
    code='\n;\n'.join(modules.values())
    code=code.replace('ig._initDOMReady();','')+'\n;ig._initDOMReady();'
    html=text('index.html')
    css=text('encore.css')
    css=re.sub(r"url\('([^']+)'\)",lambda m:'url('+uri(m[1])+')',css)
    html=html.replace('<link rel="stylesheet" href="encore.css">','<style>'+css+'</style>')
    def inline(match):
        src=match[1]
        if src=='lib/game/main.js':
            return ''
        js=code if src=='lib/impact/impact.js' else text(src)
        return '<script>\n'+js.replace('</script','<\\/script')+'\n</script>'
    html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
    images=set(re.findall(r"media/[a-zA-Z0-9_./ -]+?\.(?:jpg|png|gif|webp)",html))
    files = images | {str(p.relative_to(root)) for p in (root/'media/audio').glob('*.mp3')}
    assets = {f:uri(f) for f in sorted(files)}
    licenses='\n'.join(text(path) for path in ['lib/impact/LICENSE','media/type/barlowcondensed-OFL.txt','media/type/silkscreen-OFL.txt'])
    html=html.replace('<title>','<!--\n'+licenses.replace('--','—')+'\n--><title>')
    html=html.replace('<body>','<body><script>window.packAssets='+json.dumps(assets)+';</script>')
    print(len(modules),'modules,',len(files),'media files')
    return html

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('destination',type=Path)
    args=parser.parse_args()
    html=bundle()
    with args.destination.open('x') as f:
        f.write(html)
    print(args.destination,args.destination.stat().st_size)
