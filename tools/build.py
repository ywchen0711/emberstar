"""Pack art/ into assets/ for the game: hero animation strips, enemy sprites, icons, plus assets/manifest.json."""
import json, os, io, urllib.request, zipfile
from PIL import Image
R = json.load(open('tools/roster.json', encoding='utf-8'))
man = {'heroes': {}, 'enemies': {}, 'icons': []}

def foot_and_box(im):
    a = im.getchannel('A'); bb = a.getbbox()
    return bb  # (x0,y0,x1,y1)

for k in R['heroes']:
    d = f'art/heroes/{k}/anim'; info = {'anims': {}}
    for a in sorted(os.listdir(d)):
        fs = [Image.open(f'{d}/{a}/{f}').convert('RGBA') for f in sorted(os.listdir(f'{d}/{a}'))]
        w, h = fs[0].size
        strip = Image.new('RGBA', (w * len(fs), h))
        for i, f in enumerate(fs): strip.paste(f, (i * w, 0))
        strip.save(f'assets/heroes/{k}_{a}.png')
        info['anims'][a] = len(fs); info['size'] = w
    bb = foot_and_box(Image.open(f'{d}/idle/00.png').convert('RGBA'))
    info['foot'] = bb[3]; info['top'] = bb[1]
    man['heroes'][k] = info

for grp, folder in (('monsters', 'monsters'), ('bosses', 'bosses')):
    for row in R[grp]:
        key = row[0]; im = Image.open(f'art/{folder}/{key}.png').convert('RGBA')
        bb = foot_and_box(im); im.save(f'assets/{folder}/{key}.png')
        man['enemies'][key] = {'folder': folder, 'size': im.size[0], 'foot': bb[3], 'top': bb[1], 'w': bb[2] - bb[0]}

for name, i in R.get('items', {}).items():
    p = f'art/items/{name}.png'
    if not os.path.exists(p):
        os.makedirs('art/items', exist_ok=True)
        data = urllib.request.urlopen(f'https://api.pixellab.ai/mcp/objects/{i}/download', timeout=120).read()
        if data[:2] == b'PK':
            z = zipfile.ZipFile(io.BytesIO(data)); data = z.read([n for n in z.namelist() if n.endswith('.png')][0])
        open(p, 'wb').write(data)
    Image.open(p).convert('RGBA').save(f'assets/icons/{name}.png'); man['icons'].append(name)

# exploration: hero walk strips (one per direction) and 8-direction stills for heroes and NPCs
DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east']
man['walk'] = {}
HC = 96   # hero walk/standing frames: 96px, feet at y=86 (see prep_walk.py)
for k in R['heroes']:
    rot = Image.new('RGBA', (HC * 8, HC))
    for i, d in enumerate(DIRS):
        st = Image.open(f'art/heroes/{k}/{d}.png').convert('RGBA')
        rot.alpha_composite(st, (i * HC + (HC - st.width) // 2, 86 - st.getchannel('A').getbbox()[3]))
        fs = sorted(f for f in os.listdir(f'art/heroes/{k}/walk') if f.startswith(d + '_'))
        strip = Image.new('RGBA', (HC * len(fs), HC))
        for j, f in enumerate(fs): strip.paste(Image.open(f'art/heroes/{k}/walk/{f}').convert('RGBA'), (j * HC, 0))
        strip.save(f'assets/walk/{k}_{d}.png')
        man['walk'][k] = len(fs)
    rot.save(f'assets/walk/{k}_rot.png')
man['npcs'] = {}
for k, (nm, _) in R['npcs'].items():
    rot = Image.new('RGBA', (64 * 8, 64))
    for i, d in enumerate(DIRS): rot.paste(Image.open(f'art/npcs/{k}/{d}.png').convert('RGBA'), (i * 64, 0))
    rot.save(f'assets/npcs/{k}_rot.png'); man['npcs'][k] = nm
man['dirs'] = DIRS

json.dump(man, open('assets/manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(man['heroes']), len(man['enemies']), len(man['icons']))
