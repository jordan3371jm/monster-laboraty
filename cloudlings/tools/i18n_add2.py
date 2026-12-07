# v2.1 strings (market, hurry, release). Run: python3 -I tools/i18n_add2.py
import json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'i18n')
KEYS = ['hurry', 'marketTitle', 'marketInfo', 'market_uncommon', 'market_rare', 'market_missing', 'released', 'releaseBtn']
T = {
 'en': ['Hatch now', "Today's market", 'New offers every day. Each one can be bought once.', 'Cloud egg', 'Rare egg', 'Missing from your Cloudpedia', '{n} drops: the extras flew home happy!', 'Let extras fly home (keep {k})'],
 'it': ['Schiudi subito', 'Mercato di oggi', 'Offerte nuove ogni giorno. Ognuna si compra una volta.', 'Uovo di nuvola', 'Uovo raro', 'Manca nella tua Cloudpedia', '{n} gocce: i Cloudlings in più sono tornati a casa felici!', 'Libera quelli in più (ne tieni {k})'],
 'es': ['Abrir ya', 'Mercado de hoy', 'Ofertas nuevas cada día. Cada una se compra una vez.', 'Huevo de nube', 'Huevo raro', 'Falta en tu Nubepedia', '{n} gotas: ¡los de sobra volvieron a casa felices!', 'Deja volar a los de sobra (guardas {k})'],
 'pt': ['Chocar agora', 'Mercado de hoje', 'Ofertas novas todo dia. Cada uma pode ser comprada uma vez.', 'Ovo de nuvem', 'Ovo raro', 'Falta na sua Nuvempédia', '{n} gotas: os extras voltaram felizes para casa!', 'Deixe os extras voarem (fica com {k})'],
 'fr': ['Faire éclore', 'Marché du jour', 'De nouvelles offres chaque jour. Chacune ne s’achète qu’une fois.', 'Œuf de nuage', 'Œuf rare', 'Manque dans ta Nuagepédia', '{n} gouttes : les surplus sont rentrés chez eux, ravis !', 'Laisse partir les surplus (tu en gardes {k})'],
 'de': ['Jetzt schlüpfen', 'Heutiger Markt', 'Jeden Tag neue Angebote. Jedes kann einmal gekauft werden.', 'Wolkenei', 'Seltenes Ei', 'Fehlt in deiner Wolkenpedia', '{n} Tropfen: Die übrigen sind glücklich heimgeflogen!', 'Übrige heimfliegen lassen ({k} behalten)'],
 'tr': ['Hemen çıkar', 'Bugünün pazarı', 'Her gün yeni teklifler. Her biri bir kez alınabilir.', 'Bulut yumurtası', 'Nadir yumurta', 'Bulutpedinde eksik', '{n} damla: fazlalar mutlu mutlu evlerine uçtu!', 'Fazlaları uçur ({k} tane kalsın)'],
 'ru': ['Вылупить сейчас', 'Рынок дня', 'Новые предложения каждый день. Каждое можно купить один раз.', 'Облачное яйцо', 'Редкое яйцо', 'Нет в твоей Облакопедии', 'Капли: {n}. Лишние облачата счастливо улетели домой!', 'Отпустить лишних (оставить {k})'],
}
for lang, vals in T.items():
    assert len(vals) == len(KEYS), lang
    path = os.path.join(ROOT, lang + '.json')
    d = json.load(open(path, encoding='utf8'))
    for k, v in zip(KEYS, vals):
        d[k] = v
    json.dump(d, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
en = json.load(open(os.path.join(ROOT, 'en.json'), encoding='utf8'))
bad = 0
for lang in T:
    d = json.load(open(os.path.join(ROOT, lang + '.json'), encoding='utf8'))
    for k in en:
        if k not in d or sorted(set(re.findall(r'\{\w+\}', en[k]))) != sorted(set(re.findall(r'\{\w+\}', d[k]))): print(lang, k); bad += 1
print('ok' if not bad else 'problems', len(en))
