# v2.2 strings: game modes. Run: python3 -I tools/i18n_add4.py
import json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'i18n')
KEYS = ['mode_classic', 'mode_rush', 'mode_flock', 'mode_endless', 'mode_zen',
        'moded_classic', 'moded_rush', 'moded_flock', 'moded_endless', 'moded_zen',
        'timeUp', 'calmDone', 'flockHome', 'distance', 'bestDist', 'flockSaved', 'flockBonus', 'nextStarDist', 'nextStarFlock',
        'ach_modes_all', 'achd_modes_all']
T = {
 'en': ['Classic', 'Rush', 'Lost Flock', 'Endless', 'Calm',
        'Fly to the island, gather Cloudlings and earn up to 3 stars.', '60 seconds on the clock: no breath to watch. Rings add 2 seconds, every hit takes 3.', 'Eight lost Cloudlings follow you. Storms and cheeky birds scatter them: bring them all home!', 'No island at the end: it only gets harder. How far can you fly?', 'No hazards and no breath to watch: a gentle flight for the youngest. Half the drops.',
        "Time's up!", 'Calm flight', 'Flock home!', '{n} m', 'Best {n} m', 'Lost Cloudlings brought home: {a} / {b}', '+{n} rescue', 'Next star at {n} m', 'Bring all {n} home for 3 stars',
        'Every way to fly', 'Play Rush, Lost Flock, Endless and Calm'],
 'it': ['Classico', 'Corsa', 'Gregge smarrito', 'Infinito', 'Tranquillo',
        "Vola fino all'isola, raduna i Cloudlings e guadagna fino a 3 stelle.", '60 secondi sul cronometro, niente fiato da controllare. Gli anelli danno 2 secondi, ogni colpo ne toglie 3.', 'Otto Cloudlings sperduti ti seguono. Temporali e uccelli dispettosi li disperdono: riportali tutti a casa!', "Nessuna isola d'arrivo: diventa sempre più difficile. Fin dove riesci a volare?", 'Niente ostacoli e niente fiato: un volo tranquillo per i più piccoli. Metà gocce.',
        'Tempo scaduto!', 'Volo tranquillo', 'Gregge a casa!', '{n} m', 'Record {n} m', 'Cloudlings sperduti riportati a casa: {a} / {b}', '+{n} salvataggio', 'Prossima stella a {n} m', 'Riportali a casa tutti e {n} per 3 stelle',
        'Tutti i modi di volare', 'Gioca Corsa, Gregge smarrito, Infinito e Tranquillo'],
 'es': ['Clásico', 'Carrera', 'Rebaño perdido', 'Infinito', 'Calma',
        'Vuela hasta la isla, reúne Cloudlings y gana hasta 3 estrellas.', '60 segundos en el reloj, sin aliento que vigilar. Los anillos dan 2 segundos, cada golpe quita 3.', 'Ocho Cloudlings perdidos te siguen. Tormentas y pájaros traviesos los dispersan: ¡llévalos a todos a casa!', 'Sin isla al final: cada vez más difícil. ¿Hasta dónde puedes volar?', 'Sin peligros ni aliento que vigilar: un vuelo suave para los más pequeños. Mitad de gotas.',
        '¡Se acabó el tiempo!', 'Vuelo en calma', '¡Rebaño en casa!', '{n} m', 'Récord {n} m', 'Cloudlings perdidos llevados a casa: {a} / {b}', '+{n} rescate', 'Siguiente estrella a {n} m', 'Lleva a los {n} a casa para 3 estrellas',
        'Todas las formas de volar', 'Juega Carrera, Rebaño perdido, Infinito y Calma'],
 'pt': ['Clássico', 'Corrida', 'Bando perdido', 'Infinito', 'Calmo',
        'Voe até a ilha, reúna Cloudlings e ganhe até 3 estrelas.', '60 segundos no relógio, sem fôlego para vigiar. Anéis dão 2 segundos, cada batida tira 3.', 'Oito Cloudlings perdidos seguem você. Tempestades e pássaros travessos os espalham: leve todos para casa!', 'Sem ilha no fim: fica cada vez mais difícil. Até onde você consegue voar?', 'Sem perigos e sem fôlego para vigiar: um voo tranquilo para os menores. Metade das gotas.',
        'Acabou o tempo!', 'Voo tranquilo', 'Bando em casa!', '{n} m', 'Recorde {n} m', 'Cloudlings perdidos levados para casa: {a} / {b}', '+{n} resgate', 'Próxima estrela em {n} m', 'Leve todos os {n} para casa para 3 estrelas',
        'Todos os jeitos de voar', 'Jogue Corrida, Bando perdido, Infinito e Calmo'],
 'fr': ['Classique', 'Course', 'Troupeau perdu', 'Infini', 'Calme',
        "Vole jusqu'à l'île, rassemble des Cloudlings et gagne jusqu'à 3 étoiles.", "60 secondes au chrono, pas de souffle à surveiller. Les anneaux donnent 2 secondes, chaque choc en retire 3.", 'Huit Cloudlings perdus te suivent. Orages et oiseaux espiègles les dispersent : ramène-les tous !', "Pas d'île à la fin : c'est de plus en plus dur. Jusqu'où peux-tu voler ?", 'Ni danger ni souffle à surveiller : un vol doux pour les plus petits. Moitié moins de gouttes.',
        'Temps écoulé !', 'Vol tranquille', 'Troupeau rentré !', '{n} m', 'Record {n} m', 'Cloudlings perdus ramenés : {a} / {b}', '+{n} sauvetage', 'Prochaine étoile à {n} m', 'Ramène les {n} pour 3 étoiles',
        'Toutes les façons de voler', 'Joue Course, Troupeau perdu, Infini et Calme'],
 'de': ['Klassisch', 'Rennen', 'Verlorene Herde', 'Endlos', 'Ruhig',
        'Flieg zur Insel, sammle Cloudlings und hol bis zu 3 Sterne.', '60 Sekunden auf der Uhr, kein Atem zu beachten. Ringe geben 2 Sekunden, jeder Treffer kostet 3.', 'Acht verlorene Cloudlings folgen dir. Gewitter und freche Vögel zerstreuen sie: Bring alle nach Hause!', 'Keine Insel am Ende: Es wird immer schwerer. Wie weit kannst du fliegen?', 'Keine Gefahren, kein Atem zu beachten: ein sanfter Flug für die Kleinsten. Halb so viele Tropfen.',
        'Zeit um!', 'Ruhiger Flug', 'Herde daheim!', '{n} m', 'Rekord {n} m', 'Verlorene Cloudlings heimgebracht: {a} / {b}', '+{n} Rettung', 'Nächster Stern bei {n} m', 'Bring alle {n} heim für 3 Sterne',
        'Alle Arten zu fliegen', 'Spiele Rennen, Verlorene Herde, Endlos und Ruhig'],
 'tr': ['Klasik', 'Yarış', 'Kayıp sürü', 'Sonsuz', 'Sakin',
        'Adaya uç, Cloudling topla ve 3 yıldıza kadar kazan.', 'Saatte 60 saniye, nefes derdi yok. Halkalar 2 saniye verir, her darbe 3 saniye alır.', 'Sekiz kayıp Cloudling seni takip ediyor. Fırtınalar ve yaramaz kuşlar onları dağıtır: hepsini eve getir!', 'Sonunda ada yok: giderek zorlaşır. Ne kadar uzağa uçabilirsin?', 'Tehlike yok, nefes derdi yok: küçükler için yumuşak bir uçuş. Yarı damla.',
        'Süre doldu!', 'Sakin uçuş', 'Sürü evde!', '{n} m', 'Rekor {n} m', 'Eve getirilen kayıp Cloudlingler: {a} / {b}', '+{n} kurtarma', 'Sonraki yıldız {n} m', '3 yıldız için {n} tanesini de eve getir',
        'Her uçuş tarzı', 'Yarış, Kayıp sürü, Sonsuz ve Sakin modlarını oyna'],
 'ru': ['Классика', 'Гонка', 'Потерянная стая', 'Бесконечный', 'Спокойный',
        'Долети до острова, собери облачат и получи до 3 звёзд.', '60 секунд на таймере, за дыханием следить не нужно. Кольца дают 2 секунды, каждый удар отнимает 3.', 'За тобой летят восемь потерявшихся облачат. Грозы и озорные птицы разгоняют их: верни всех домой!', 'В конце нет острова: становится всё труднее. Как далеко ты долетишь?', 'Без опасностей и без дыхания: спокойный полёт для самых маленьких. Капель вдвое меньше.',
        'Время вышло!', 'Спокойный полёт', 'Стая дома!', '{n} м', 'Рекорд {n} м', 'Облачат возвращено домой: {a} / {b}', '+{n} за спасение', 'Следующая звезда: {n} м', 'Верни домой всех {n} ради 3 звёзд',
        'Все способы летать', 'Сыграй в Гонку, Потерянную стаю, Бесконечный и Спокойный'],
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
