import json, sys, collections
# v2.10: flight difficulty (normal, hard, extreme)
root = sys.argv[1]
K = ['diff_normal', 'diff_hard', 'diff_extreme', 'diffd_normal', 'diffd_hard', 'diffd_extreme', 'diffTag']
T = {
'en': ["Normal", "Hard", "Extreme", "The usual sky: relaxed, for everyone.",
       "Walls of storm clouds, thorn balls, more obstacles. Points ×{s} · drops ×{d} · rare Cloudlings ×{r}",
       "Very hard: obstacles everywhere, faster, every hit costs a Cloudling. Points ×{s} · drops ×{d} · rare Cloudlings ×{r}",
       "{d} sky · points ×{n}"],
'it': ["Normale", "Difficile", "Estremo", "Il cielo di sempre: tranquillo, per tutti.",
       "Muri di nuvole tempesta, palle di spine, più ostacoli. Punti ×{s} · gocce ×{d} · Cloudlings rari ×{r}",
       "Difficilissimo: ostacoli ovunque, più veloce, ogni colpo ti fa perdere un Cloudling. Punti ×{s} · gocce ×{d} · Cloudlings rari ×{r}",
       "Cielo {d} · punti ×{n}"],
'es': ["Normal", "Difícil", "Extremo", "El cielo de siempre: tranquilo, para todos.",
       "Muros de nubes de tormenta, bolas de espinas, más obstáculos. Puntos ×{s} · gotas ×{d} · Cloudlings raros ×{r}",
       "Dificilísimo: obstáculos por todas partes, más rápido, cada golpe cuesta un Cloudling. Puntos ×{s} · gotas ×{d} · Cloudlings raros ×{r}",
       "Cielo {d} · puntos ×{n}"],
'pt': ["Normal", "Difícil", "Extremo", "O céu de sempre: tranquilo, para todos.",
       "Muros de nuvens de tempestade, bolas de espinhos, mais obstáculos. Pontos ×{s} · gotas ×{d} · Cloudlings raros ×{r}",
       "Dificílimo: obstáculos por todo lado, mais rápido, cada batida custa um Cloudling. Pontos ×{s} · gotas ×{d} · Cloudlings raros ×{r}",
       "Céu {d} · pontos ×{n}"],
'fr': ["Normal", "Difficile", "Extrême", "Le ciel habituel : tranquille, pour tous.",
       "Murs de nuages d'orage, boules d'épines, plus d'obstacles. Points ×{s} · gouttes ×{d} · Cloudlings rares ×{r}",
       "Très difficile : obstacles partout, plus rapide, chaque choc coûte un Cloudling. Points ×{s} · gouttes ×{d} · Cloudlings rares ×{r}",
       "Ciel {d} · points ×{n}"],
'de': ["Normal", "Schwer", "Extrem", "Der gewohnte Himmel: entspannt, für alle.",
       "Wände aus Sturmwolken, Dornenkugeln, mehr Hindernisse. Punkte ×{s} · Tropfen ×{d} · seltene Cloudlings ×{r}",
       "Sehr schwer: überall Hindernisse, schneller, jeder Treffer kostet ein Cloudling. Punkte ×{s} · Tropfen ×{d} · seltene Cloudlings ×{r}",
       "Himmel {d} · Punkte ×{n}"],
'tr': ["Normal", "Zor", "Aşırı", "Her zamanki gökyüzü: sakin, herkes için.",
       "Fırtına bulutu duvarları, dikenli toplar, daha çok engel. Puan ×{s} · damla ×{d} · nadir Cloudling ×{r}",
       "Çok zor: her yerde engel, daha hızlı, her çarpma bir Cloudling'e mal olur. Puan ×{s} · damla ×{d} · nadir Cloudling ×{r}",
       "{d} gökyüzü · puan ×{n}"],
'ru': ["Обычно", "Сложно", "Экстрим", "Привычное небо: спокойно, для всех.",
       "Стены грозовых туч, колючие шары, больше препятствий. Очки ×{s} · капли ×{d} · редкие Cloudlings ×{r}",
       "Очень сложно: препятствия повсюду, быстрее, каждый удар стоит одного Cloudling. Очки ×{s} · капли ×{d} · редкие Cloudlings ×{r}",
       "Небо: {d} · очки ×{n}"],
}
for lang, vals in T.items():
    assert len(vals) == len(K), (lang, len(vals))
    p = f'{root}/data/i18n/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in zip(K, vals): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
    open(p, 'a').write('\n')
print('ok')
