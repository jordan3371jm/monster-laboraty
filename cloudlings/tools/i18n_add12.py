import json, sys, collections
# v2.10.1: First steps goals, More modes, rare egg ad
root = sys.argv[1]
K = ['starter', 'starterInfo', 'st_fly', 'st_harvest', 'st_catch', 'st_stars', 'st_hard', 'stTomorrow', 'stInDays', 'moreModes', 'adRareEgg', 'rareEggWon']
T = {
'en': ["First steps", "New goals open each day for three days. Come back to collect them all!", "Fly {n} times", "Harvest your garden {n} times",
       "Catch {n} Cloudlings", "Get 3 stars in a flight", "Land a Hard or Extreme sky", "Opens tomorrow", "Opens in {n} days", "More modes",
       "Rare egg", "Rare egg won! It hatches on your island"],
'it': ["Primi passi", "Nuovi obiettivi ogni giorno per tre giorni. Torna a prenderli tutti!", "Vola {n} volte", "Raccogli dal giardino {n} volte",
       "Cattura {n} Cloudlings", "Prendi 3 stelle in un volo", "Atterra in un cielo Difficile o Estremo", "Si apre domani", "Si apre tra {n} giorni", "Altre modalità",
       "Uovo raro", "Uovo raro vinto! Si schiude sulla tua isola"],
'es': ["Primeros pasos", "Nuevos objetivos cada día durante tres días. ¡Vuelve a por todos!", "Vuela {n} veces", "Cosecha tu jardín {n} veces",
       "Atrapa {n} Cloudlings", "Consigue 3 estrellas en un vuelo", "Aterriza en un cielo Difícil o Extremo", "Se abre mañana", "Se abre en {n} días", "Más modos",
       "Huevo raro", "¡Huevo raro ganado! Eclosiona en tu isla"],
'pt': ["Primeiros passos", "Novos objetivos todo dia durante três dias. Volte para pegar todos!", "Voe {n} vezes", "Colha do jardim {n} vezes",
       "Pegue {n} Cloudlings", "Faça 3 estrelas em um voo", "Pouse num céu Difícil ou Extremo", "Abre amanhã", "Abre em {n} dias", "Mais modos",
       "Ovo raro", "Ovo raro ganho! Ele choca na sua ilha"],
'fr': ["Premiers pas", "De nouveaux objectifs chaque jour pendant trois jours. Reviens tous les prendre !", "Vole {n} fois", "Récolte ton jardin {n} fois",
       "Attrape {n} Cloudlings", "Obtiens 3 étoiles en un vol", "Atterris dans un ciel Difficile ou Extrême", "Ouvre demain", "Ouvre dans {n} jours", "Autres modes",
       "Œuf rare", "Œuf rare gagné ! Il éclot sur ton île"],
'de': ["Erste Schritte", "Drei Tage lang jeden Tag neue Ziele. Komm zurück und hol sie alle!", "Fliege {n}-mal", "Ernte deinen Garten {n}-mal ab",
       "Fange {n} Cloudlings", "Hol 3 Sterne in einem Flug", "Lande in einem schweren oder extremen Himmel", "Öffnet morgen", "Öffnet in {n} Tagen", "Weitere Modi",
       "Seltenes Ei", "Seltenes Ei gewonnen! Es schlüpft auf deiner Insel"],
'tr': ["İlk adımlar", "Üç gün boyunca her gün yeni hedefler. Hepsini almak için geri gel!", "{n} kez uç", "Bahçeni {n} kez hasat et",
       "{n} Cloudling yakala", "Bir uçuşta 3 yıldız al", "Zor ya da Aşırı bir gökyüzüne in", "Yarın açılır", "{n} gün sonra açılır", "Diğer modlar",
       "Nadir yumurta", "Nadir yumurta kazandın! Adanda çatlayacak"],
'ru': ["Первые шаги", "Три дня подряд новые цели каждый день. Возвращайся за всеми!", "Соверши {n} полёта", "Собери урожай {n} раза",
       "Поймай {n} Cloudlings", "Получи 3 звезды за полёт", "Приземлись в сложном или экстремальном небе", "Откроется завтра", "Откроется через {n} дн.", "Другие режимы",
       "Редкое яйцо", "Редкое яйцо получено! Оно вылупится на твоём острове"],
}
for lang, vals in T.items():
    assert len(vals) == len(K), (lang, len(vals))
    p = f'{root}/data/i18n/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in zip(K, vals): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
    open(p, 'a').write('\n')
print('ok')
