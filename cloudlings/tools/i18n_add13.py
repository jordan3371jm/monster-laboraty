import json, sys, collections
# v2.11: Christmas look and event
root = sys.argv[1]
K = ['xmasLook', 'eventXmas', 'ev_christmas', 'evd_christmas', 'xmasGift', 'xmasGiftSub', 'xmasGiftBig', 'xmasGiftDone']
T = {
'en': ["Christmas look", "Christmas event", "Christmas in the Sky", "Christmas has come to the sky! Three festive Cloudlings with holly and golden bells fly in every sky until 6 January.",
       "Today's Christmas present", "Open it: +{n} drops", "Christmas surprise: +{n} drops and a rare egg!", "Opened. Come back tomorrow for another present!"],
'it': ["Tema natalizio", "Evento di Natale", "Natale nel Cielo", "È arrivato il Natale nel cielo! Tre Cloudlings festosi con agrifoglio e campanellini d'oro volano in tutti i cieli fino al 6 gennaio.",
       "Regalo di Natale di oggi", "Aprilo: +{n} gocce", "Sorpresa di Natale: +{n} gocce e un uovo raro!", "Aperto. Torna domani per un altro regalo!"],
'es': ["Tema navideño", "Evento de Navidad", "Navidad en el Cielo", "¡Ha llegado la Navidad al cielo! Tres Cloudlings festivos con acebo y campanitas doradas vuelan en todos los cielos hasta el 6 de enero.",
       "Regalo de Navidad de hoy", "Ábrelo: +{n} gotas", "Sorpresa navideña: ¡+{n} gotas y un huevo raro!", "Abierto. ¡Vuelve mañana por otro regalo!"],
'pt': ["Tema de Natal", "Evento de Natal", "Natal no Céu", "O Natal chegou ao céu! Três Cloudlings festivos com azevinho e sininhos dourados voam em todos os céus até 6 de janeiro.",
       "Presente de Natal de hoje", "Abra: +{n} gotas", "Surpresa de Natal: +{n} gotas e um ovo raro!", "Aberto. Volte amanhã para outro presente!"],
'fr': ["Thème de Noël", "Événement de Noël", "Noël dans le Ciel", "Noël est arrivé dans le ciel ! Trois Cloudlings festifs avec du houx et des clochettes dorées volent dans tous les ciels jusqu'au 6 janvier.",
       "Cadeau de Noël du jour", "Ouvre-le : +{n} gouttes", "Surprise de Noël : +{n} gouttes et un œuf rare !", "Ouvert. Reviens demain pour un autre cadeau !"],
'de': ["Weihnachtslook", "Weihnachts-Event", "Weihnachten am Himmel", "Weihnachten ist am Himmel angekommen! Drei festliche Cloudlings mit Stechpalme und goldenen Glöckchen fliegen bis zum 6. Januar in jedem Himmel.",
       "Heutiges Weihnachtsgeschenk", "Öffnen: +{n} Tropfen", "Weihnachtsüberraschung: +{n} Tropfen und ein seltenes Ei!", "Geöffnet. Komm morgen für ein neues Geschenk wieder!"],
'tr': ["Noel teması", "Noel etkinliği", "Gökyüzünde Noel", "Gökyüzüne Noel geldi! Çobanpüskülü ve altın çanlı üç neşeli Cloudling 6 Ocak'a kadar her gökyüzünde uçuyor.",
       "Bugünün Noel hediyesi", "Aç: +{n} damla", "Noel sürprizi: +{n} damla ve nadir bir yumurta!", "Açıldı. Yeni bir hediye için yarın gel!"],
'ru': ["Новогоднее оформление", "Новогоднее событие", "Рождество в небе", "В небо пришло Рождество! Три праздничных Cloudling с остролистом и золотыми колокольчиками летают во всех небесах до 6 января.",
       "Подарок дня", "Открыть: +{n} капель", "Рождественский сюрприз: +{n} капель и редкое яйцо!", "Открыто. Возвращайся завтра за новым подарком!"],
}
LORE = {
'en': {
 'jinglepuff': {"story": "Jinglepuff rings its little bell every time it laughs, and it laughs a lot. It shows up in December to wake the sleepy clouds for the holidays.", "trait": "Cheerful and noisy", "likes": "Bells, carols and sugared biscuits", "fact": "It has never managed to fly quietly."},
 'tinseltwirl': {"story": "Tinseltwirl spins so fast that it leaves trails of golden tinsel behind it. The stars lend it a little light every Christmas.", "trait": "Sparkly and restless", "likes": "Tinsel, fairy lights and spinning", "fact": "It decorates a whole cloud in one evening."},
 'starnoel': {"story": "Starnoel is said to come down only on the longest nights of the year, carrying a star that lights the way home for lost Cloudlings.", "trait": "Calm and kind", "likes": "Quiet snowy nights", "fact": "Nobody has ever seen it twice in the same sky."},
},
'it': {
 'jinglepuff': {"story": "Jinglepuff fa suonare il suo campanellino ogni volta che ride, e ride tantissimo. Arriva a dicembre per svegliare le nuvole assonnate per le feste.", "trait": "Allegro e rumoroso", "likes": "Campanelle, canti di Natale e biscotti glassati", "fact": "Non è mai riuscito a volare in silenzio."},
 'tinseltwirl': {"story": "Tinseltwirl gira così veloce che si lascia dietro scie di festoni dorati. Ogni Natale le stelle gli prestano un po' della loro luce.", "trait": "Scintillante e irrequieto", "likes": "Festoni, lucine e girare in tondo", "fact": "Addobba una nuvola intera in una sola sera."},
 'starnoel': {"story": "Si dice che Starnoel scenda solo nelle notti più lunghe dell'anno, portando una stella che illumina la strada di casa ai Cloudlings smarriti.", "trait": "Calmo e gentile", "likes": "Le notti silenziose e innevate", "fact": "Nessuno l'ha mai visto due volte nello stesso cielo."},
},
'es': {
 'jinglepuff': {"story": "Jinglepuff hace sonar su campanita cada vez que se ríe, y se ríe muchísimo. Llega en diciembre para despertar a las nubes dormilonas por las fiestas.", "trait": "Alegre y ruidoso", "likes": "Campanas, villancicos y galletas glaseadas", "fact": "Nunca ha conseguido volar en silencio."},
 'tinseltwirl': {"story": "Tinseltwirl gira tan rápido que deja estelas de espumillón dorado. Cada Navidad las estrellas le prestan un poco de luz.", "trait": "Brillante e inquieto", "likes": "Espumillón, lucecitas y dar vueltas", "fact": "Decora una nube entera en una sola tarde."},
 'starnoel': {"story": "Dicen que Starnoel solo baja en las noches más largas del año, con una estrella que alumbra el camino a casa de los Cloudlings perdidos.", "trait": "Tranquilo y amable", "likes": "Las noches nevadas y silenciosas", "fact": "Nadie lo ha visto dos veces en el mismo cielo."},
},
'pt': {
 'jinglepuff': {"story": "Jinglepuff toca o seu sininho toda vez que ri, e ri muito. Chega em dezembro para acordar as nuvens sonolentas para as festas.", "trait": "Alegre e barulhento", "likes": "Sinos, canções de Natal e biscoitos com glacê", "fact": "Nunca conseguiu voar em silêncio."},
 'tinseltwirl': {"story": "Tinseltwirl gira tão rápido que deixa rastros de festões dourados. Todo Natal as estrelas lhe emprestam um pouco de luz.", "trait": "Brilhante e inquieto", "likes": "Festões, luzinhas e girar", "fact": "Decora uma nuvem inteira em uma só noite."},
 'starnoel': {"story": "Dizem que Starnoel só desce nas noites mais longas do ano, trazendo uma estrela que ilumina o caminho de casa dos Cloudlings perdidos.", "trait": "Calmo e gentil", "likes": "Noites silenciosas com neve", "fact": "Ninguém nunca o viu duas vezes no mesmo céu."},
},
'fr': {
 'jinglepuff': {"story": "Jinglepuff fait tinter sa clochette chaque fois qu'il rit, et il rit beaucoup. Il arrive en décembre pour réveiller les nuages endormis pour les fêtes.", "trait": "Joyeux et bruyant", "likes": "Les clochettes, les chants de Noël et les biscuits glacés", "fact": "Il n'a jamais réussi à voler en silence."},
 'tinseltwirl': {"story": "Tinseltwirl tourne si vite qu'il laisse des traînées de guirlandes dorées. Chaque Noël, les étoiles lui prêtent un peu de lumière.", "trait": "Pétillant et agité", "likes": "Les guirlandes, les lumières et tourner", "fact": "Il décore un nuage entier en une seule soirée."},
 'starnoel': {"story": "On dit que Starnoel ne descend que pendant les nuits les plus longues de l'année, avec une étoile qui éclaire le chemin des Cloudlings perdus.", "trait": "Calme et gentil", "likes": "Les nuits silencieuses et enneigées", "fact": "Personne ne l'a jamais vu deux fois dans le même ciel."},
},
'de': {
 'jinglepuff': {"story": "Jinglepuff lässt sein Glöckchen klingeln, wann immer es lacht, und es lacht viel. Es kommt im Dezember, um die müden Wolken für die Feiertage zu wecken.", "trait": "Fröhlich und laut", "likes": "Glocken, Weihnachtslieder und Zuckerplätzchen", "fact": "Leise fliegen hat es noch nie geschafft."},
 'tinseltwirl': {"story": "Tinseltwirl dreht sich so schnell, dass es goldene Lamettaspuren hinterlässt. Jedes Weihnachten leihen ihm die Sterne ein wenig Licht.", "trait": "Glitzernd und unruhig", "likes": "Lametta, Lichterketten und Drehen", "fact": "Es schmückt eine ganze Wolke an einem Abend."},
 'starnoel': {"story": "Man sagt, Starnoel kommt nur in den längsten Nächten des Jahres herab, mit einem Stern, der verirrten Cloudlings den Heimweg leuchtet.", "trait": "Ruhig und freundlich", "likes": "Stille, verschneite Nächte", "fact": "Niemand hat es je zweimal am selben Himmel gesehen."},
},
'tr': {
 'jinglepuff': {"story": "Jinglepuff her güldüğünde zilini çalar, ve çok güler. Bayramlar için uykulu bulutları uyandırmak üzere aralıkta gelir.", "trait": "Neşeli ve gürültülü", "likes": "Çanlar, Noel şarkıları ve şekerli kurabiyeler", "fact": "Hiç sessizce uçmayı başaramadı."},
 'tinseltwirl': {"story": "Tinseltwirl o kadar hızlı döner ki arkasında altın sim izleri bırakır. Her Noel yıldızlar ona biraz ışık ödünç verir.", "trait": "Parıltılı ve yerinde duramaz", "likes": "Simler, ışıklar ve dönmek", "fact": "Bir bulutu tek akşamda baştan süsler."},
 'starnoel': {"story": "Starnoel'in yalnızca yılın en uzun gecelerinde indiği, kaybolan Cloudling'lere evin yolunu gösteren bir yıldız taşıdığı söylenir.", "trait": "Sakin ve nazik", "likes": "Sessiz, karlı geceler", "fact": "Kimse onu aynı gökyüzünde iki kez görmedi."},
},
'ru': {
 'jinglepuff': {"story": "Jinglepuff звенит колокольчиком каждый раз, когда смеётся, а смеётся он часто. Он прилетает в декабре, чтобы разбудить сонные облака к праздникам.", "trait": "Весёлый и шумный", "likes": "Колокольчики, рождественские песни и глазированное печенье", "fact": "Ему ни разу не удалось пролететь тихо."},
 'tinseltwirl': {"story": "Tinseltwirl кружится так быстро, что оставляет за собой следы золотой мишуры. Каждое Рождество звёзды одалживают ему немного света.", "trait": "Сверкающий и непоседливый", "likes": "Мишура, гирлянды и кружение", "fact": "За один вечер украшает целое облако."},
 'starnoel': {"story": "Говорят, Starnoel спускается только в самые длинные ночи года и несёт звезду, освещающую дорогу домой потерявшимся Cloudlings.", "trait": "Спокойный и добрый", "likes": "Тихие снежные ночи", "fact": "Никто не видел его дважды в одном и том же небе."},
},
}
for lang, vals in T.items():
    assert len(vals) == len(K), (lang, len(vals))
    p = f'{root}/data/i18n/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in zip(K, vals): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
    p = f'{root}/data/lore/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in LORE[lang].items(): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
print('ok')
