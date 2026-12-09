import json, sys, collections
# v2.9: flight scenes (places): 12 names + 3 labels
root = sys.argv[1]
K = ['scene_windmills', 'scene_cherry', 'scene_glacier', 'scene_chalet', 'scene_lighthouse', 'scene_abyss',
     'scene_canyon', 'scene_pyramids', 'scene_moongarden', 'scene_nebula', 'scene_candy', 'scene_festival',
     'placeNew', 'placesFound', 'placesSky']
T = {
'en': ["Windmill Hills", "Cherry Garden", "Crystal Glacier", "Mountain Lodge", "Storm Lighthouse", "Sky Abyss",
       "Red Canyon", "Sand Pyramids", "Moon Garden", "Star Nebula", "Sugar Isles", "Balloon Festival",
       "New place!", "Places discovered: {a}/{b}", "places {a}/{b}"],
'it': ["Colline dei Mulini", "Giardino dei Ciliegi", "Ghiacciaio di Cristallo", "Rifugio di Montagna", "Faro della Tempesta", "Abissi del Cielo",
       "Canyon Rosso", "Piramidi di Sabbia", "Giardino della Luna", "Nebulosa Stellare", "Isole di Zucchero", "Festa delle Mongolfiere",
       "Nuovo luogo!", "Luoghi scoperti: {a}/{b}", "luoghi {a}/{b}"],
'es': ["Colinas de Molinos", "Jardín de Cerezos", "Glaciar de Cristal", "Refugio de Montaña", "Faro de la Tormenta", "Abismo del Cielo",
       "Cañón Rojo", "Pirámides de Arena", "Jardín de la Luna", "Nebulosa Estelar", "Islas de Azúcar", "Fiesta de los Globos",
       "¡Nuevo lugar!", "Lugares descubiertos: {a}/{b}", "lugares {a}/{b}"],
'pt': ["Colinas dos Moinhos", "Jardim das Cerejeiras", "Geleira de Cristal", "Refúgio da Montanha", "Farol da Tempestade", "Abismo do Céu",
       "Cânion Vermelho", "Pirâmides de Areia", "Jardim da Lua", "Nebulosa Estelar", "Ilhas de Açúcar", "Festa dos Balões",
       "Lugar novo!", "Lugares descobertos: {a}/{b}", "lugares {a}/{b}"],
'fr': ["Collines des Moulins", "Jardin des Cerisiers", "Glacier de Cristal", "Chalet des Cimes", "Phare de la Tempête", "Abysses du Ciel",
       "Canyon Rouge", "Pyramides de Sable", "Jardin de la Lune", "Nébuleuse Étoilée", "Îles en Sucre", "Fête des Montgolfières",
       "Nouveau lieu !", "Lieux découverts : {a}/{b}", "lieux {a}/{b}"],
'de': ["Mühlenhügel", "Kirschgarten", "Kristallgletscher", "Berghütte", "Sturmleuchtturm", "Himmelstiefe",
       "Roter Canyon", "Sandpyramiden", "Mondgarten", "Sternennebel", "Zuckerinseln", "Ballonfest",
       "Neuer Ort!", "Entdeckte Orte: {a}/{b}", "Orte {a}/{b}"],
'tr': ["Yel Değirmeni Tepeleri", "Kiraz Bahçesi", "Kristal Buzul", "Dağ Evi", "Fırtına Feneri", "Gökyüzü Derinlikleri",
       "Kızıl Kanyon", "Kum Piramitleri", "Ay Bahçesi", "Yıldız Bulutsusu", "Şeker Adaları", "Balon Şenliği",
       "Yeni yer!", "Keşfedilen yerler: {a}/{b}", "yerler {a}/{b}"],
'ru': ["Холмы мельниц", "Вишнёвый сад", "Хрустальный ледник", "Горный домик", "Штормовой маяк", "Небесная бездна",
       "Красный каньон", "Песчаные пирамиды", "Лунный сад", "Звёздная туманность", "Сахарные острова", "Праздник шаров",
       "Новое место!", "Открыто мест: {a}/{b}", "места {a}/{b}"],
}
for lang, vals in T.items():
    assert len(vals) == len(K), (lang, len(vals))
    p = f'{root}/data/i18n/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in zip(K, vals): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
    open(p, 'a').write('\n')
print('ok')
