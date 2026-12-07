import json, sys, collections
# v2.8: Weather Cloudlings and Sky Guardians in the main Cloudpedia
root = sys.argv[1]
K = ['albumWeather', 'albumWeatherInfo', 'albumGuardians', 'albumGuardiansInfo', 'loreHomeAll', 'loreHowWeather', 'loreHowGuardian',
     'fxCloud', 'sp_guardian', 'ach_weather_all', 'achd_weather_all', 'ach_guardians_all', 'achd_guardians_all', 'achd_species_30']
T = {
'en': ["Weather Cloudlings",
 "From island level {n}, each weather brings its own Cloudling: it flies only while that weather is in the sky. Check the forecast and come back at the right time!",
 "Sky Guardians",
 "From island level {n}, the Guardian of a sky may come down when you reach a combo of {c} there. Each sky has its own.",
 "Every sky", "Fly during: {w}", "Reach a combo of {c} in {b}",
 "Cloudling: {n}", "A Guardian comes down!",
 "Weather watcher", "Find all 12 Weather Cloudlings", "Friend of the Guardians", "Meet the Guardians of all 6 skies", "Discover the first 48 Cloudlings"],
'it': ["Cloudlings del tempo",
 "Dal livello {n} dell'isola ogni meteo porta il suo Cloudling: vola solo finché c'è quel meteo. Guarda le previsioni e torna al momento giusto!",
 "Guardiani dei cieli",
 "Dal livello {n} dell'isola il Guardiano di un cielo può scendere quando lì raggiungi una combo di {c}. Ogni cielo ha il suo.",
 "Tutti i cieli", "Vola durante: {w}", "Fai una combo di {c} in {b}",
 "Cloudling: {n}", "Scende un Guardiano!",
 "Meteorologo", "Trova tutti i 12 Cloudlings del tempo", "Amico dei Guardiani", "Incontra i Guardiani di tutti e 6 i cieli", "Scopri i primi 48 Cloudlings"],
'es': ["Cloudlings del tiempo",
 "Desde el nivel {n} de la isla, cada tiempo trae su propio Cloudling: solo vuela mientras dura ese tiempo. ¡Mira el pronóstico y vuelve en el momento justo!",
 "Guardianes de los cielos",
 "Desde el nivel {n} de la isla, el Guardián de un cielo puede bajar cuando allí alcanzas un combo de {c}. Cada cielo tiene el suyo.",
 "Todos los cielos", "Vuela durante: {w}", "Consigue un combo de {c} en {b}",
 "Cloudling: {n}", "¡Baja un Guardián!",
 "Observador del tiempo", "Encuentra los 12 Cloudlings del tiempo", "Amigo de los Guardianes", "Conoce a los Guardianes de los 6 cielos", "Descubre los primeros 48 Cloudlings"],
'pt': ["Cloudlings do tempo",
 "A partir do nível {n} da ilha, cada tempo traz o seu Cloudling: ele só voa enquanto esse tempo dura. Veja a previsão e volte na hora certa!",
 "Guardiões dos céus",
 "A partir do nível {n} da ilha, o Guardião de um céu pode descer quando você faz um combo de {c} lá. Cada céu tem o seu.",
 "Todos os céus", "Voe durante: {w}", "Faça um combo de {c} em {b}",
 "Cloudling: {n}", "Um Guardião está descendo!",
 "Observador do tempo", "Encontre os 12 Cloudlings do tempo", "Amigo dos Guardiões", "Conheça os Guardiões dos 6 céus", "Descubra os primeiros 48 Cloudlings"],
'fr': ["Cloudlings de la météo",
 "Dès le niveau {n} de l'île, chaque météo amène son propre Cloudling : il ne vole que tant que dure cette météo. Regarde les prévisions et reviens au bon moment !",
 "Gardiens des cieux",
 "Dès le niveau {n} de l'île, le Gardien d'un ciel peut descendre quand tu y atteins un combo de {c}. Chaque ciel a le sien.",
 "Tous les cieux", "Vole pendant : {w}", "Fais un combo de {c} dans {b}",
 "Cloudling : {n}", "Un Gardien descend !",
 "Guetteur du temps", "Trouve les 12 Cloudlings de la météo", "Ami des Gardiens", "Rencontre les Gardiens des 6 cieux", "Découvre les 48 premiers Cloudlings"],
'de': ["Wetter-Cloudlings",
 "Ab Inselstufe {n} bringt jedes Wetter seinen eigenen Cloudling: Er fliegt nur, solange dieses Wetter herrscht. Schau in die Vorhersage und komm zur richtigen Zeit zurück!",
 "Himmelswächter",
 "Ab Inselstufe {n} kann der Wächter eines Himmels herabkommen, wenn du dort eine Kombo von {c} schaffst. Jeder Himmel hat seinen eigenen.",
 "Alle Himmel", "Flieg bei: {w}", "Schaffe eine Kombo von {c} in {b}",
 "Cloudling: {n}", "Ein Wächter kommt herab!",
 "Wetterbeobachter", "Finde alle 12 Wetter-Cloudlings", "Freund der Wächter", "Triff die Wächter aller 6 Himmel", "Entdecke die ersten 48 Cloudlings"],
'tr': ["Hava Cloudlingleri",
 "Ada seviyesi {n}'den itibaren her havanın kendi Cloudling'i var: yalnızca o hava sürerken uçar. Tahmine bak ve doğru zamanda geri gel!",
 "Gökyüzü Muhafızları",
 "Ada seviyesi {n}'den itibaren, bir gökyüzünde {c} kombo yaptığında oranın Muhafızı aşağı inebilir. Her gökyüzünün kendi Muhafızı var.",
 "Tüm gökyüzleri", "Hava şuyken uç: {w}", "{b} gökyüzünde {c} kombo yap",
 "Cloudling: {n}", "Bir Muhafız iniyor!",
 "Hava gözlemcisi", "12 Hava Cloudlingini de bul", "Muhafızların dostu", "6 gökyüzünün Muhafızlarıyla tanış", "İlk 48 Cloudlingi keşfet"],
'ru': ["Погодные Cloudlings",
 "С {n} уровня острова у каждой погоды свой Cloudling: он летает, только пока держится эта погода. Смотри прогноз и возвращайся вовремя!",
 "Стражи небес",
 "С {n} уровня острова Страж неба может спуститься, когда ты наберёшь там комбо {c}. У каждого неба свой Страж.",
 "Все небеса", "Летай в погоду: {w}", "Набери комбо {c} в небе «{b}»",
 "Cloudling: {n}", "Спускается Страж!",
 "Наблюдатель погоды", "Найди всех 12 погодных Cloudlings", "Друг Стражей", "Встреть Стражей всех 6 небес", "Открой первых 48 Cloudlings"],
}
for lang, vals in T.items():
    assert len(vals) == len(K), (lang, len(vals))
    p = f'{root}/data/i18n/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in zip(K, vals): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
    open(p, 'a').write('\n')
print('ok')
