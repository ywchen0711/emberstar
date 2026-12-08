"""Unpack the v3 walk animations (raw/walkv3/<hero>.zip) into art/heroes/<k>/walk as 96px frames, feet at y=86.
Standing rotations are padded the same way in build.py, so standing and walking line up."""
import zipfile, io, os, shutil
from PIL import Image, ImageOps
C, FOOT = 96, 86
DIRS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']
# a few directions came out flawed; use the mirror of the opposite side instead
MIRROR = {('josh', 'north-west'): 'north-east', ('jasper', 'east'): 'west'}
MOLE = (0x4b, 0x20, 0x31, 255)
PAINTED = []

def feet(im): return im.getchannel('A').getbbox()[3]

def place(im, foot):
    out = Image.new('RGBA', (C, C)); out.alpha_composite(im, ((C - im.width) // 2, FOOT - foot)); return out

def frames(z, d):
    fs = sorted(x for x in z.namelist() if f'/animations/walk-v3/{d}/' in x)
    return [Image.open(io.BytesIO(z.read(f))).convert('RGBA') for f in fs]

def paint_mole(k, d, ims):
    """Find the face of the standing pose in each walk frame and put Jasper's mole on it."""
    st = Image.open(f'art/heroes/{k}/{d}.png').convert('RGBA')
    rot = place(st, feet(st))
    # the hand-painted mole in the 64px standing pose (the outline shares its colour, so use the known spot)
    x64, y64 = {'south': (29, 28), 'south-east': (35, 28), 'east': (35, 28), 'south-west': (23, 28)}[d]
    mx, my = x64 + (C - st.width) // 2, y64 + FOOT - feet(st)
    assert rot.getpixel((mx, my)) == MOLE, (d, rot.getpixel((mx, my)))
    pr = rot.load()
    win = [(x, y) for x in range(mx - 13, mx + 14) for y in range(my - 26, my - 12) if pr[x, y][3]]   # the knit cap: rigid, unlike the face
    for im in ims:
        pi = im.load(); best = None
        for dx in range(-6, 7):
            for dy in range(-6, 7):
                e = 0
                for x, y in win:
                    a, b = pr[x, y], pi[x + dx, y + dy]
                    e += abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) + (0 if b[3] else 300)
                if best is None or e < best[0]: best = (e, dx, dy)
        e, dx, dy = best
        if e / len(win) < 90: pi[mx + dx, my + dy] = MOLE; PAINTED.append((d, dx, dy, round(e / len(win))))

for k in ['jeff', 'erin', 'josh', 'jasper']:
    z = zipfile.ZipFile(f'raw/walkv3/{k}.zip')
    dst = f'art/heroes/{k}/walk'
    keep = f'art/heroes/{k}/walk_template_v1'
    if not os.path.exists(keep): shutil.copytree(dst, keep)
    shutil.rmtree(dst); os.makedirs(dst)
    for d in DIRS:
        src = MIRROR.get((k, d))
        ims = [ImageOps.mirror(f) for f in frames(z, src)] if src else frames(z, d)
        f0 = feet(ims[0])
        ims = [place(f, f0) for f in ims]
        if k == 'jasper' and d in ('south', 'south-east', 'east', 'south-west'): paint_mole(k, d, ims)
        for i, im in enumerate(ims): im.save(f'{dst}/{d}_{i:02d}.png')
    print(k, 'ok')
    if k == 'jasper': print('mole frames painted:', PAINTED)
