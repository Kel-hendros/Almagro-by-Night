import random, zlib, struct, math, sys
N = 512
def octave(p, seed):
    r = random.Random(seed)
    g = [[r.random() for _ in range(p)] for _ in range(p)]
    out = [[0.0]*N for _ in range(N)]
    step = p / N
    # precompute x interpolation
    xs = []
    for x in range(N):
        fx = x*step; x0 = int(fx); t = fx-x0; t = t*t*(3-2*t)
        xs.append((x0 % p, (x0+1) % p, t))
    for y in range(N):
        y0, y1, ty = xs[y]
        a, b = g[y0], g[y1]
        row = out[y]
        for x in range(N):
            x0, x1, tx = xs[x]
            top = a[x0] + (a[x1]-a[x0])*tx
            bot = b[x0] + (b[x1]-b[x0])*tx
            row[x] = top + (bot-top)*ty
    return out
def fbm(periods, seed, gain=0.5, ridged=False):
    acc = [[0.0]*N for _ in range(N)]; amp = 1.0; total = 0.0
    for i, p in enumerate(periods):
        o = octave(p, seed*100+i)
        for y in range(N):
            ar, orow = acc[y], o[y]
            for x in range(N):
                v = orow[x]
                if ridged: v = 1 - abs(2*v-1)
                ar[x] += v*amp
        total += amp; amp *= gain
    lo = min(map(min, acc)); hi = max(map(max, acc))
    return [[(v-lo)/(hi-lo) for v in row] for row in acc]
def lerp(a, b, t): return tuple(a[i]+(b[i]-a[i])*t for i in range(3))
def ramp(stops, t):
    for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
        if t <= t1: return lerp(c0, c1, (t-t0)/(t1-t0) if t1 > t0 else 0)
    return stops[-1][1]
def save(name, pix):
    raw = bytearray()
    for row in pix:
        raw.append(0)
        for c in row: raw += bytes(max(0, min(255, int(round(v)))) for v in c)
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t+d))
    with open(name+'.png', 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', N, N, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(raw), 6)) + chunk(b'IEND', b''))
def paint(name, field, stops, grain=0.0, seed=1, curve=1.0):
    r = random.Random(seed)
    save(name, [[tuple(v + (r.random()-0.5)*grain for v in ramp(stops, t**curve)) for t in row] for row in field])
which = sys.argv[1:]
def want(n): return not which or n in which
if want('humo'):
    paint('humo', fbm([3,6,12,24,48], 1), [(0,(22,23,27)),(0.5,(58,60,66)),(1,(128,131,138))], curve=1.3)
if want('nubes'):
    paint('nubes', fbm([2,4,8,16,32,64], 2), [(0,(96,106,122)),(0.45,(168,176,188)),(1,(240,242,245))])
if want('bruma'):
    paint('bruma', fbm([2,4,8,16,32], 3, gain=0.55), [(0,(10,22,34)),(0.5,(32,62,80)),(1,(110,150,164))], curve=1.2)
if want('pergamino'):
    paint('pergamino', fbm([3,6,12,48,128], 4, gain=0.6), [(0,(150,118,76)),(0.5,(196,170,124)),(1,(228,208,170))], grain=10, seed=4)
if want('cemento'):
    # Cemento o asfalto, para el techo de un edificio sin explorar: parejo, de grano fino, con manchas apenas y piedritas sueltas.
    stain = fbm([3, 7, 13], 5)
    fine = fbm([64, 128, 256], 15, gain=0.8)
    r = random.Random(25)
    pix = []
    for y in range(N):
        row = []
        for x in range(N):
            v = 104 + (stain[y][x]-0.5)*16 + (fine[y][x]-0.5)*34 + (r.random()-0.5)*20
            speck = r.random()
            if speck < 0.012: v -= 30
            elif speck > 0.99: v += 26
            row.append((v, v, v*0.985))
        pix.append(row)
    save('cemento', pix)
if want('tinieblas'):
    paint('tinieblas', fbm([3,5,9,17,31,59], 6, gain=0.6, ridged=True), [(0,(6,4,8)),(0.55,(22,8,14)),(0.8,(84,12,22)),(1,(150,26,34))], curve=1.3)
