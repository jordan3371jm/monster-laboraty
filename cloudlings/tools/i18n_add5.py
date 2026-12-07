# v2.3 strings: market long-term offers. Run: python3 -I tools/i18n_add5.py
import json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'i18n')
KEYS = ['charmName', 'charmInfo', 'charmReady', 'market_legendary', 'market_charm']
T = {
 'en': ['Mutation charm', 'Your next Nest hatch gets a mutation', 'Ready: works on your next fusion', 'Legendary egg', 'Charm'],
 'it': ['Amuleto mutazione', 'La prossima schiusa nel Nido avrà una mutazione', "Pronto: vale per la prossima fusione", 'Uovo leggendario', 'Amuleto'],
 'es': ['Amuleto de mutación', 'Tu próxima eclosión en el Nido tendrá una mutación', 'Listo: sirve para tu próxima fusión', 'Huevo legendario', 'Amuleto'],
 'pt': ['Amuleto de mutação', 'Sua próxima eclosão no Ninho terá uma mutação', 'Pronto: vale para sua próxima fusão', 'Ovo lendário', 'Amuleto'],
 'fr': ['Charme de mutation', 'Ta prochaine éclosion au Nid aura une mutation', 'Prêt : sert pour ta prochaine fusion', 'Œuf légendaire', 'Charme'],
 'de': ['Mutationsamulett', 'Dein nächstes Schlüpfen im Nest bekommt eine Mutation', 'Bereit: gilt für deine nächste Fusion', 'Legendäres Ei', 'Amulett'],
 'tr': ['Mutasyon tılsımı', 'Yuvadaki bir sonraki çıkış mutasyonlu olur', 'Hazır: bir sonraki füzyonda çalışır', 'Efsanevi yumurta', 'Tılsım'],
 'ru': ['Амулет мутации', 'Следующее вылупление в гнезде даст мутацию', 'Готов: сработает при следующем слиянии', 'Легендарное яйцо', 'Амулет'],
}
for lang, vals in T.items():
    assert len(vals) == len(KEYS), (lang, len(vals))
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
