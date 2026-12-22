import json, sys, collections
# v2.12 (Playgama QA): the rare egg ad button says that a video is shown (rule 2.2.1); the desktop dash key hint
root = sys.argv[1]
K = ['adRareEgg', 'dashKey']
T = {
'en': ["Watch a video: get a rare egg", "Space"],
'it': ["Guarda un video: ricevi un uovo raro", "Spazio"],
'es': ["Mira un vídeo: consigue un huevo raro", "Espacio"],
'pt': ["Veja um vídeo: ganhe um ovo raro", "Espaço"],
'fr': ["Regarde une vidéo : gagne un œuf rare", "Espace"],
'de': ["Video ansehen: ein seltenes Ei erhalten", "Leertaste"],
'tr': ["Video izle: nadir bir yumurta kazan", "Boşluk"],
'ru': ["Посмотреть видео: получить редкое яйцо", "Пробел"],
}
for lang, vals in T.items():
    assert len(vals) == len(K), (lang, len(vals))
    p = f'{root}/data/i18n/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in zip(K, vals): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
print('ok')
