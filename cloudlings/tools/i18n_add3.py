# v3 strings: new skies, elements, events. Run: python3 -I tools/i18n_add3.py
import json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'i18n')
KEYS = ['el_heat', 'el_star', 'plant_cactus', 'plant_glowflower', 'biome_desert', 'biome_aurora', 'biome_archipelago', 'w_heatwave', 'w_starfall',
        'sp_butterflySwarm', 'sp_avalanche', 'sp_thunderRun', 'sp_sandstorm', 'sp_meteorShower', 'sp_rainbowRush',
        'feat_meadows', 'feat_peaks', 'feat_lagoon', 'feat_desert', 'feat_aurora', 'feat_archipelago',
        'popMirage', 'popConstellation', 'popRush', 'ach_skies_6', 'achd_skies_6']
T = {
 'en': ['Heat', 'Stars', 'Blooming cactus', 'Glowflower', 'Golden Desert', 'Aurora Night', 'Rainbow Archipelago', 'Heatwave', 'Starfall',
        'Butterfly swarm!', 'Avalanche!', 'Thunder run!', 'Sandstorm!', 'Meteor shower!', 'Rainbow rush!',
        'Catch the butterflies, mind the cheeky birds', 'Ice spires rise from the clouds: fly over them', 'Lightning lanes flash, then strike', 'Warm updrafts lift you, mirages trick you', 'Night sky: dodge shooting stars, link constellations', 'Every sky at once: rainbow gates double your drops',
        'Mirage!', 'Constellation! +{n}', 'Rainbow rush! Drops x2', 'Sky explorer', 'Fly in all six skies'],
 'it': ['Calura', 'Stelle', 'Cactus fiorito', 'Fiore luminoso', "Deserto d'Oro", 'Notte Aurora', 'Arcipelago Arcobaleno', 'Ondata di calore', 'Pioggia di stelle',
        'Sciame di farfalle!', 'Valanga!', 'Corsa dei fulmini!', 'Tempesta di sabbia!', 'Pioggia di meteore!', 'Scia arcobaleno!',
        'Prendi le farfalle, occhio agli uccelli dispettosi', 'Guglie di ghiaccio spuntano dalle nuvole: volaci sopra', 'Corsie di fulmini lampeggiano, poi colpiscono', 'Correnti calde ti sollevano, i miraggi ti ingannano', 'Cielo notturno: schiva le stelle cadenti, unisci le costellazioni', 'Tutti i cieli insieme: le porte arcobaleno raddoppiano le gocce',
        'Miraggio!', 'Costellazione! +{n}', 'Scia arcobaleno! Gocce x2', 'Esploratore del cielo', 'Vola in tutti e sei i cieli'],
 'es': ['Calor', 'Estrellas', 'Cactus en flor', 'Flor luminosa', 'Desierto Dorado', 'Noche Aurora', 'Archipiélago Arcoíris', 'Ola de calor', 'Lluvia de estrellas',
        '¡Enjambre de mariposas!', '¡Avalancha!', '¡Carrera de rayos!', '¡Tormenta de arena!', '¡Lluvia de meteoros!', '¡Racha arcoíris!',
        'Atrapa mariposas, ojo con los pájaros traviesos', 'Agujas de hielo salen de las nubes: vuela por encima', 'Carriles de rayos parpadean y luego golpean', 'Corrientes cálidas te elevan, los espejismos te engañan', 'Cielo nocturno: esquiva estrellas fugaces, une constelaciones', 'Todos los cielos a la vez: los portales arcoíris duplican las gotas',
        '¡Espejismo!', '¡Constelación! +{n}', '¡Racha arcoíris! Gotas x2', 'Explorador del cielo', 'Vuela en los seis cielos'],
 'pt': ['Calor', 'Estrelas', 'Cacto florido', 'Flor luminosa', 'Deserto Dourado', 'Noite Aurora', 'Arquipélago Arco-íris', 'Onda de calor', 'Chuva de estrelas',
        'Enxame de borboletas!', 'Avalanche!', 'Corrida de raios!', 'Tempestade de areia!', 'Chuva de meteoros!', 'Rajada arco-íris!',
        'Pegue as borboletas, cuidado com os pássaros travessos', 'Torres de gelo saem das nuvens: voe por cima', 'Faixas de raios piscam e depois atingem', 'Correntes quentes te levantam, miragens te enganam', 'Céu noturno: desvie de estrelas cadentes, ligue constelações', 'Todos os céus juntos: portais arco-íris dobram as gotas',
        'Miragem!', 'Constelação! +{n}', 'Rajada arco-íris! Gotas x2', 'Explorador do céu', 'Voe nos seis céus'],
 'fr': ['Chaleur', 'Étoiles', 'Cactus fleuri', 'Fleur lumineuse', "Désert d'Or", 'Nuit Aurore', 'Archipel Arc-en-ciel', 'Canicule', "Pluie d'étoiles",
        'Nuée de papillons !', 'Avalanche !', 'Course des éclairs !', 'Tempête de sable !', 'Pluie de météores !', 'Élan arc-en-ciel !',
        'Attrape les papillons, gare aux oiseaux espiègles', 'Des pics de glace sortent des nuages : passe au-dessus', 'Des couloirs d’éclairs clignotent puis frappent', 'Les courants chauds te soulèvent, les mirages te trompent', 'Ciel de nuit : évite les étoiles filantes, relie les constellations', 'Tous les ciels à la fois : les portes arc-en-ciel doublent les gouttes',
        'Mirage !', 'Constellation ! +{n}', 'Élan arc-en-ciel ! Gouttes x2', 'Explorateur du ciel', 'Vole dans les six ciels'],
 'de': ['Hitze', 'Sterne', 'Blühender Kaktus', 'Leuchtblume', 'Goldene Wüste', 'Polarlichtnacht', 'Regenbogen-Archipel', 'Hitzewelle', 'Sternenregen',
        'Schmetterlingsschwarm!', 'Lawine!', 'Blitzlauf!', 'Sandsturm!', 'Meteorschauer!', 'Regenbogenrausch!',
        'Fang Schmetterlinge, pass auf freche Vögel auf', 'Eisspitzen ragen aus den Wolken: flieg darüber', 'Blitzbahnen blinken und schlagen dann ein', 'Warme Aufwinde heben dich, Fata Morganas täuschen dich', 'Nachthimmel: weiche Sternschnuppen aus, verbinde Sternbilder', 'Alle Himmel zugleich: Regenbogentore verdoppeln die Tropfen',
        'Fata Morgana!', 'Sternbild! +{n}', 'Regenbogenrausch! Tropfen x2', 'Himmelsforscher', 'Fliege in allen sechs Himmeln'],
 'tr': ['Sıcak', 'Yıldızlar', 'Çiçekli kaktüs', 'Işıltı çiçeği', 'Altın Çöl', 'Kutup Işığı Gecesi', 'Gökkuşağı Takımadaları', 'Sıcak hava dalgası', 'Yıldız yağmuru',
        'Kelebek sürüsü!', 'Çığ!', 'Şimşek koşusu!', 'Kum fırtınası!', 'Meteor yağmuru!', 'Gökkuşağı hızı!',
        'Kelebekleri yakala, yaramaz kuşlara dikkat', 'Bulutlardan buz kuleleri yükselir: üstlerinden uç', 'Şimşek şeritleri yanıp söner, sonra çarpar', 'Sıcak hava seni kaldırır, seraplar kandırır', 'Gece göğü: kayan yıldızlardan kaç, takımyıldızları birleştir', 'Tüm gökler bir arada: gökkuşağı kapıları damlaları ikiye katlar',
        'Serap!', 'Takımyıldız! +{n}', 'Gökkuşağı hızı! Damla x2', 'Gökyüzü kâşifi', 'Altı gökyüzünün hepsinde uç'],
 'ru': ['Жара', 'Звёзды', 'Цветущий кактус', 'Светоцвет', 'Золотая пустыня', 'Ночь сияния', 'Радужный архипелаг', 'Зной', 'Звездопад',
        'Рой бабочек!', 'Лавина!', 'Гонка молний!', 'Песчаная буря!', 'Метеоритный дождь!', 'Радужный рывок!',
        'Лови бабочек и берегись озорных птиц', 'Из облаков растут ледяные шпили: пролетай над ними', 'Полосы молний мигают, а потом бьют', 'Тёплые потоки поднимают, миражи обманывают', 'Ночное небо: уворачивайся от падающих звёзд, собирай созвездия', 'Все небеса сразу: радужные врата удваивают капли',
        'Мираж!', 'Созвездие! +{n}', 'Радужный рывок! Капли x2', 'Исследователь неба', 'Полетай во всех шести небесах'],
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
