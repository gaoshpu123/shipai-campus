"""Rebuild the playable site from code here and a separate local resource directory."""
import argparse, hashlib, json, re, sys
from pathlib import Path

ROOT=Path(__file__).resolve().parent
SRC=ROOT/'src'
PARTS=('00','01','02','04','05','24','26','52','53')
DATA=('offlineAssets','atlas','publicChunks','fieldFrames','objectData','assets17','forkData12','touring7','extraViews','extraRoutes')
CODE={'src/play'+i+'.js' for i in PARTS}|{'src/index.html','src/robots.txt','build.py','.gitignore','.gitattributes','README.md'}
CODE.update({'pages.py','.github/workflows/pages.yml'})
MARKER=re.compile(r'/\*SHIPAI:(\w+)\*/null')

def audit():
    paths=[p for p in ROOT.rglob('*') if '.git' not in p.relative_to(ROOT).parts]
    if any(p.is_symlink() or getattr(p,'is_junction',lambda:False)() for p in paths):
        raise ValueError('Links cannot be published.')
    found={p.relative_to(ROOT).as_posix() for p in paths if p.is_file()}
    if found!=CODE:raise ValueError('Unexpected or missing project files: '+str(sorted(found^CODE)))
    slots=[]
    for rel in sorted(found):
        text=(ROOT/rel).read_text('utf-8')
        if not rel.startswith('src/'):continue
        if re.search(r'[A-Za-z0-9+/=]{128,}|data:[^,]{0,80};base64,[A-Za-z0-9+/]{10}|texture-[0-9a-f]+\.jpg|campus-\d+-[0-9a-f]+\.bin|/friends/|-----BEGIN .*PRIVATE KEY|github_pat_|gh[pousr]_[A-Za-z0-9]{34}|[A-Za-z]:[\\/](?:Users|gpt)[\\/]',text):
            raise ValueError('Asset payload or private reference in '+rel)
        slots.extend(MARKER.findall(text))
    if sorted(slots)!=sorted(DATA):raise ValueError('Check asset references')
    print('Code audit OK:',len(found),'files;',len(slots),'external data blocks')

def digest(b):
    return hashlib.sha256(b).hexdigest()[:12]

def build(assets,out):
    for p in (assets,out):
        if p==ROOT or ROOT in p.parents:raise ValueError('Keep assets and outputs outside the code repository.')
    if assets==out or assets in out.parents or out in assets.parents:raise ValueError('Use separate folders.')
    if out.exists():raise FileExistsError('Choose a new output directory to preserve previous versions.')
    payload={k:(assets/(k+'.json')).read_text('utf-8') for k in DATA}
    for data in payload.values():
        if not isinstance(json.loads(data),(list,dict)) or re.search('</script',data,re.I):
            raise ValueError('Invalid external data')
    frames=json.loads(payload['fieldFrames'])
    if not all(len(x)==4 and x[:2]==[None,None] for x in frames):raise ValueError('Remove photo references')
    files={'.nojekyll':b'','robots.txt':(SRC/'robots.txt').read_bytes()}
    def resource(name,pattern):
        m=re.fullmatch(pattern,name)
        if not m or (assets/name).is_symlink():raise ValueError('Unexpected resource')
        content=(assets/name).read_bytes()
        if m[1]!=digest(content):raise ValueError('Integrity failure: '+name)
        files[name]=content
        return len(content)
    for name in json.loads(payload['offlineAssets']).values():
        resource(name,r'texture-([0-9a-f]{12})\.jpg')
    for name,size in json.loads(payload['publicChunks']):
        if resource(name,r'campus-\d{2}-([0-9a-f]{12})\.bin')!=size:raise ValueError('Incomplete mesh')
    html=(SRC/'index.html').read_text('utf-8')
    for part in PARTS:
        name='play'+part
        text=(SRC/(name+'.js')).read_text('utf-8')
        data=MARKER.sub(lambda m:payload[m[1]],text).encode()
        file=name+'-'+digest(data)+'.js'
        files[file]=data
        tag='src="'+name+'.js"'
        if html.count(tag)!=1:raise ValueError('Missing script reference '+name)
        html=html.replace(tag,'src="'+file+'"')
    files['index.html']=html.encode()
    out.mkdir(parents=True)
    for f,b in files.items():
        with (out/f).open('xb') as dst:dst.write(b)
    print('Built',len(files),'files in a separate directory.')

if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    ap=argparse.ArgumentParser()
    ap.add_argument('--assets',type=Path)
    ap.add_argument('--out',type=Path)
    opt=ap.parse_args()
    audit()
    if opt.assets or opt.out:
        if not opt.assets or not opt.out:ap.error('Specify both --assets and --out')
        build(opt.assets.resolve(),opt.out.resolve())
