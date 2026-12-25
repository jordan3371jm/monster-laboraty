#!/usr/bin/env python3
"""Dà un corpo pieno ai disegni di campioni, nemici e boss (public/m) rimasti semitrasparenti.

Molti ritratti erano stati ritagliati da uno sfondo nero trasformando il nero in trasparenza: più un punto era scuro, più era vuoto. Davanti al
finestrone dell'arena i mostri scuri quasi sparivano e gli occhi degli altri erano slavati. Qui il disegno resta lo stesso: dietro gli si mette una
sagoma piena, di una versione scura dei colori che ha intorno, e si tolgono i pixel accesi che il ritaglio aveva lasciato lungo i bordi.

Uso:  python3 scripts/corpi.py --controlla       elenca i disegni ancora semitrasparenti (esito 1 se ce ne sono)
      python3 scripts/corpi.py [--in CARTELLA]   li sistema, sul posto o nella cartella indicata. Quelli già pieni non si toccano
Richiede numpy e Pillow. Serve solo se si aggiungono disegni nuovi con lo stesso difetto."""
import sys
from collections import deque
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

QUI = Path(__file__).resolve().parent.parent / 'public' / 'm'
PIENO = .85  # opacità media di un disegno a posto (senza contare i punti vuoti)
# eccezioni, per nome (coordinate x, y su 256×256):
#   pulizia = quante volte togliere i pixel del ritaglio (di norma 3): nelle ragnatele i fili sottili fanno parte del disegno
#   pieni   = vuoti che vanno riempiti qualunque sia la misura: pupille, bocche, ombre
#   via     = pezzi staccati da togliere: resti dello sfondo, non disegno
#   nebbia  = (x, y, raggio) dove c'è fumo o nebbia: resta un po' trasparente e non si scurisce
ECCEZIONI = {
    'aracnoscuro': {'pulizia': 1},
    'tessitelo': {'pulizia': 1},
    'fantesmina': {'pieni': [(112, 69), (133, 76)]},
    'gocciascura': {'pieni': [(78, 109), (92, 121), (137, 123), (158, 118)]},
    'candelino': {'pieni': [(98, 122), (148, 128)]},
    'amaniterror': {'pieni': [(96, 94), (168, 112), (104, 130), (152, 138)]},
    'ossetto': {'via': [(160, 241)]},
    'gelartiglio': {'nebbia': [(200, 125, 27), (150, 55, 22), (60, 165, 25), (185, 185, 25)]},
    'fulminartico': {'nebbia': [(215, 148, 28)]},
    'freddolino': {'nebbia': [(178, 155, 24)]},
}
SCURO = np.array([.030, .020, .050])  # il nero del disegno di partenza, appena violetto


def sfoca(a, r):
    k = int(np.ceil(r * 3))
    x = np.arange(-k, k + 1)
    g = np.exp(-x * x / (2 * r * r))
    g /= g.sum()
    b = np.pad(a, k)
    for asse in (0, 1):
        b = np.apply_along_axis(lambda v: np.convolve(v, g, 'same'), asse, b)
    return b[k:-k, k:-k]


def gradino(a, b, v):
    v = np.clip((v - a) / (b - a), 0, 1)
    return v * v * (3 - 2 * v)


def allarga(m, r):
    """La forma m allargata in tondo di r punti."""
    h, o = m.shape[0], np.zeros_like(m)
    for d in range(-int(np.ceil(r)), int(np.ceil(r)) + 1):
        if d * d > r * r + 1e-6:
            continue
        k, t = int(np.floor(np.sqrt(r * r - d * d) + 1e-6)), np.zeros_like(m)
        a, b = max(0, d), min(h, h + d)
        t[a:b] = m[a - d:b - d]
        c = np.cumsum(np.pad(t.astype(int), ((0, 0), (k + 1, k))), 1)
        o |= (c[:, 2 * k + 1:] - c[:, :-2 * k - 1]) > 0
    return o


def stringi(m, r):
    return ~allarga(~m, r)


def macchie(m):
    """I pezzi separati di m, ognuno come elenco di punti."""
    h, w = m.shape
    visti, pezzi = ~m, []
    for inizio in zip(*np.nonzero(m)):
        if visti[inizio]:
            continue
        coda, pezzo = deque([inizio]), []
        visti[inizio] = True
        while coda:
            y, x = coda.popleft()
            pezzo.append((y, x))
            for Y, X in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= Y < h and 0 <= X < w and not visti[Y, X]:
                    visti[Y, X] = True
                    coda.append((Y, X))
        pezzi.append(pezzo)
    return pezzi


def riempi(m, massimo, sempre=()):
    """Riempie i buchi chiusi più piccoli di «massimo» punti e quelli che contengono uno dei punti «sempre» (x, y)."""
    h, w = m.shape
    for pezzo in macchie(~m):
        if any(y in (0, h - 1) or x in (0, w - 1) for y, x in pezzo):
            continue
        if len(pezzo) < massimo or any(abs(y - Y) + abs(x - X) < 5 for y, x in pezzo for X, Y in sempre):
            for p in pezzo:
                m[p] = True
    return m


def sposta(a, d, e):
    o, (h, w) = np.zeros_like(a), a.shape
    o[max(0, -d):h - max(0, d), max(0, -e):w - max(0, e)] = a[max(0, d):h - max(0, -d), max(0, e):w - max(0, -e)]
    return o


def frangia(al):
    """I pixel lasciati dal ritaglio: accesi, in una riga spessa un punto e staccata di un punto dal bordo vero."""
    f = np.zeros(al.shape, bool)
    for d, e in ((0, 1), (1, 0), (1, 1), (1, -1)):
        v = {k: sposta(al, k * d, k * e) for k in (-3, -2, -1, 1, 2, 3)}
        sola = np.maximum(v[1], v[-1]) < .13 * al
        accanto = np.maximum.reduce([v[2], v[3], v[-2], v[-3]]) > .06
        f |= sola & ((al > .8) | ((al > .12) & accanto & (np.minimum(v[2], v[-2]) < .06)))
    return f


def opacita(al):
    return float(al[al > .05].mean())


def corpo(im, nome=''):
    a = np.asarray(im.convert('RGBA'), float) / 255
    al = a[..., 3].copy()
    media = opacita(al)
    # più il disegno è scuro, più è rimasto vuoto: si parte da tracce più deboli e si riempiono buchi più grandi.
    # In quelli chiari i vuoti tra fiamme, cristalli e fumo fanno parte del disegno e restano
    soglia, raggio, buco, fondo = (.02, 1.7, 260, .5) if media < .5 else (.05, 1.8, 130, .55) if media < .62 else (.085, 1.3, 45, .75)
    ecc = ECCEZIONI.get(nome, {})
    for _ in range(ecc.get('pulizia', 3)):
        al[frangia(al)] = 0
    col = a[..., :3] * al[..., None]  # il disegno com'era, su nero
    tracce = sfoca(al, .55)
    morbido, m = gradino(.015, .085, tracce), tracce > soglia
    for pezzo in macchie(m):
        if len(pezzo) < 6:
            for p in pezzo:
                m[p], al[p], col[p], morbido[p] = False, 0, 0, 0
    m = riempi(stringi(allarga(m, raggio), raggio) | m, buco, ecc.get('pieni', ()))
    for pezzo in sorted(macchie(m), key=len)[:-1]:  # ombre staccate che prima non si vedevano, e i resti segnati a mano
        if len(pezzo) < 80 and (max(al[p] for p in pezzo) < .2 or any((y, x) in pezzo for x, y in ecc.get('via', ()))):
            for p in pezzo:
                m[p], al[p], col[p], morbido[p] = False, 0, 0, 0
    pieno = m.astype(float)
    sagoma = np.maximum(morbido * (sfoca(pieno, 1) > .05), gradino(.28, .72, sfoca(pieno, .7)))
    # che cosa mettere dietro: dentro il corpo il nero del disegno di partenza (pupille, bocche, ombre), vicino ai bordi una versione scura dei colori intorno
    vicino = sfoca((tracce > .02).astype(float), 5) + 1e-3
    intorno = np.dstack([sfoca(col[..., i], 5) / vicino for i in range(3)])
    dentro = gradino(.86, .99, sfoca(pieno, 2.6))[..., None]
    base = (intorno * fondo + SCURO * .6) * (1 - dentro) + SCURO * dentro
    Y, X = np.mgrid[:al.shape[0], :al.shape[1]]
    for x, y, r in ecc.get('nebbia', ()):
        n = 1 - gradino(.75, 1.1, np.hypot(X - x, Y - y) / r)
        base, sagoma = base * (1 - n[..., None]) + intorno * 1.05 * n[..., None], sagoma * (1 - .45 * n)
    oa = al + (1 - al) * sagoma
    rgb = (col + base * ((1 - al) * sagoma)[..., None]) / np.maximum(oa, 1e-4)[..., None]
    return Image.fromarray((np.dstack([np.clip(rgb, 0, 1), oa]) * 255 + .5).astype('uint8'))


def leggi(f):
    return Image.open(f).convert('RGBA')


def vuoto(f):
    return opacita(np.asarray(leggi(f), float)[..., 3] / 255)


def sistema(t):
    f, dove = t
    corpo(leggi(f), f.stem).save(dove / f.name, quality=90, method=6, alpha_quality=95)
    return f.stem, vuoto(dove / f.name)


if __name__ == '__main__':
    arg = sys.argv[1:]
    da_fare = [f for f in sorted(QUI.glob('*.webp')) if vuoto(f) < PIENO]
    if '--controlla' in arg:
        print(f'{len(da_fare)} disegni semitrasparenti su {len(list(QUI.glob("*.webp")))}', *(f.stem for f in da_fare))
        sys.exit(1 if da_fare else 0)
    dove = Path(arg[arg.index('--in') + 1]) if '--in' in arg else QUI
    dove.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        fatti = list(ex.map(sistema, [(f, dove) for f in da_fare]))
    print(f'{len(fatti)} disegni sistemati', 'ancora sotto la soglia: ' + ', '.join(n for n, v in fatti if v < PIENO) if any(v < PIENO for _, v in fatti) else '')
