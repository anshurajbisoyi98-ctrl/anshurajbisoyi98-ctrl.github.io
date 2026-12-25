"""Pack rendered frames for the site.

    python tools/film/pack.py FRAMES [scene ...]

FRAMES holds <scene>/<moment>.png, where moment is 0 to 1000000 (parts of the shot), and <scene>.json with the plane's
tracked position. FRAMES/hd/<scene>_<m>.png are 1920 wide pictures of moment m/58, shown when scrolling stops.
Writes public/film/<scene>0..3.js, public/film/hd/ and src/scenes.json. Needs numpy and opencv-python-headless."""
import base64, glob, json, os, sys
import cv2, numpy as np

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CLOUD = dict(start=('#fbf1ec', '#cdc6d6'), him=('#b9aebd', '#4c4a62'), stad=('#b3a0ab', '#6a6079'), tower=('#6b7f96', '#22344a'),
             ice=('#4a4d55', '#24262c'), appr=('#a897a8', '#5d5468'), hang=('#f0d9c4', '#a9a4ab'), arr=('#ffffff', '#cccccc'))
REST = dict(start=.3, him=.45, stad=.5, tower=.5, ice=.35, appr=.6, hang=.45, arr=.95)
W, H, GW, GH = 960, 540, 64, 36
X, Y = np.meshgrid(np.arange(W, dtype='f4'), np.arange(H, dtype='f4'))
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
dis.setFinestScale(1)
level = lambda n: 3 if n % 2 else 2 if n % 4 else 1 if n % 8 else 0


def flow(a, b):
    f = dis.calc(a, b, None)
    return cv2.resize(cv2.blur(f, (9, 9)), (GW, GH), interpolation=cv2.INTER_AREA)


def gap(a, b):
    """How the picture moves from a to b and back, as bytes; scale 0 where the two don't agree and a clean in-between isn't possible."""
    ga, gb = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), cv2.cvtColor(b, cv2.COLOR_BGR2GRAY)
    f, g = flow(ga, gb), flow(gb, ga)
    F, G = [cv2.resize(v, (W, H), interpolation=cv2.INTER_LINEAR) for v in (f, g)]
    x, y = X + F[..., 0], Y + F[..., 1]
    back, seen = cv2.remap(G, x, y, 1, borderMode=1), cv2.remap(b, x, y, 1, borderMode=1)
    off = np.hypot(*(F + back).transpose(2, 0, 1)) > 4
    off &= np.abs(seen.astype('f4') - a).max(2) > 30
    off &= (x > 0) & (x < W - 1) & (y > 0) & (y < H - 1)
    bad = off.mean() * 100
    if bad > 1.2:
        return bad, ['', 0]
    s = max(1., float(np.percentile(np.abs(np.dstack([f, g])), 99.8)))
    d = np.clip(np.dstack([f, g]) / s * 127 + 128, 1, 255).round().astype('u1')
    return bad, [base64.b64encode(d.tobytes()).decode(), round(s, 2)]


table_path = os.path.join(ROOT, 'src', 'scenes.json')
table = {t['f']: t for t in json.load(open(table_path))} if os.path.exists(table_path) else {}
for q in sys.argv[2:] or CLOUD:
    paths = sorted(glob.glob(f'{SRC}/{q}/*.png'))
    ims = [cv2.imread(p) for p in paths]
    pics = [base64.b64encode(cv2.imencode('.webp', i, [cv2.IMWRITE_WEBP_QUALITY, 78])[1]).decode() for i in ims]
    gaps = [gap(a, b) for a, b in zip(ims, ims[1:])]
    for l in range(4):
        args = [q, l, [p for n, p in enumerate(pics) if level(n) == l]] + ([[g for _, g in gaps]] if l == 3 else [])
        with open(f'{ROOT}/public/film/{q}{l}.js', 'w') as f:
            f.write('pack(' + ','.join(json.dumps(a, separators=(',', ':')) for a in args) + ')')
    xs = [min(.85, max(.2, v[0])) if v[2] > 0 else .55 for v in json.load(open(f'{SRC}/{q}.json'))]
    xs = np.convolve(np.pad(xs, 9, 'edge'), np.ones(19) / 19, 'valid')
    hd = sorted(int(os.path.basename(p)[len(q) + 1:-4]) for p in glob.glob(f'{SRC}/hd/{q}_*.png'))
    os.makedirs(f'{ROOT}/public/film/hd', exist_ok=True)
    for m in hd:
        cv2.imwrite(f'{ROOT}/public/film/hd/{q}_{m}.webp', cv2.imread(f'{SRC}/hd/{q}_{m}.png'), [cv2.IMWRITE_WEBP_QUALITY, 82])
    table[q] = dict(f=q, hd=hd, t=[round(int(os.path.basename(p)[:-4]) / 1e6, 5) for p in paths], rest=REST[q],
                    x=[round(float(v), 2) for v in xs[::6]] + [round(float(xs[-1]), 2)], c=CLOUD[q])
    print(q, len(ims), 'frames; no clean in-between at', [(n, round(float(b), 1)) for n, (b, g) in enumerate(gaps) if not g[1]])
    json.dump([table[k] for k in CLOUD if k in table], open(table_path, 'w'), separators=(',', ':'))
