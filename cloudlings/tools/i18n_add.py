# Adds the v2 strings to every language file (keeps existing ones). Run: python3 -I tools/i18n_add.py
import json, re, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'i18n')
KEYS = """achDone adDoubleGift adDoubleLogin adGift awayFor awayVisitors balloonText balloonTitle best bestCombo boosted challenge
challengeSub chestDone chestSub chestTitle combo decorBonus decorInfo decorUnlocked decorations endsIn flockLost forecast fxDash
fxDrops fxEl fxGrowth fxMut fxNone fxRare giftIn giftReady hintVisitor leaderboard medal0 medal1 medal2 mutationSeen nearMiss
nearMisses newBest newWeather nextStar notesLeft open owned streak streakInfo trophies upgrades visitorArrived visitorSays
visitorTitle weatherNow weatherShared weatherTitle welcome m_stars m_visitor
w_clear w_shower w_sunny w_snowfall w_breezy w_storm w_mist w_golden w_aurora w_rainbow
decor_lantern decor_mailbox decor_bench decor_kite decor_fountain decor_windmill decor_swing decor_arch
ach_first_flight achd_first_flight ach_species_5 achd_species_5 ach_first_fusion achd_first_fusion ach_first_mutation achd_first_mutation
ach_three_stars achd_three_stars ach_combo_50 achd_combo_50 ach_visitors_5 achd_visitors_5 ach_harvest_50 achd_harvest_50
ach_flights_10 achd_flights_10 ach_level_3 achd_level_3 ach_species_15 achd_species_15 ach_decor_3 achd_decor_3
ach_challenge_gold achd_challenge_gold ach_level_6 achd_level_6 ach_flights_50 achd_flights_50 ach_combo_150 achd_combo_150
ach_species_30 achd_species_30""".split()

T = {}
T['en'] = """Trophy: {a}|Watch a video: double the gift|Watch a video: double today's gift|Watch a video: triple the gift|You were away for {t}|{n} visitors are waiting on your island|A gift balloon floated down from the sky!|Gift balloon|Best {n}|Best combo|This weather makes it grow twice as fast!|Daily Challenge
Same sky for everyone today: {b}|Chest opened, come back tomorrow!|Missions done: {a} / {b}|Daily chest|Combo {n}|Plants grow 4% faster, visitors come more often|Every decoration makes your island grow faster and attracts more visitors.|New decoration: {d}.|Decorations|Ends in|-{n} from the flock|Forecast|Dash recharges faster
Drops +{n}%|{el} plants grow x2, more {el} Cloudlings|All plants +{n}%|Mutations x{n}|Nothing special|Rare Cloudlings appear more often|Next gift in {t}|Gift ready!|Tap the heart to greet your visitor|Leaderboard|Bronze|Silver|Gold|Mutation!|Close!
Near misses|New best!|New weather: {w}!|Next star at {n} points|Visitors left you {n} drops|Open|Owned|Daily gifts in a row: {n}|Come back every day! A missed day only pauses your series.|Trophies|Upgrades|A visitor arrived on your island!|{n} came to see your garden!
A visitor!|Weather now: {w}|The sky is the same for every player. It changes every 2 hours.|Sky weather|Welcome!|Earn {n} stars in flight|Greet {n} visitors
Clear sky|Rain shower|Sunny spell|Snowfall|Breezy|Thunderstorm|Mist|Golden Hour|Aurora|Rainbow
Lantern|Mailbox|Bench|Kite|Fountain|Windmill|Swing|Flower arch
First flight|Finish your first flight|Five friends|Discover 5 species|First fusion|Start a fusion in the Nest|Something special|Find a mutated Cloudling
Three stars|Earn 3 stars in a flight|Combo 50|Reach a 50 combo|Good host|Greet 5 visitors|Green fingers|Harvest 50 plants
Sky regular|Fly 10 times|Island level 3|Reach island level 3|Collector|Discover 15 species|Home sweet home|Place 3 decorations
Gold medal|Win gold in the Daily Challenge|Island level 6|Reach island level 6|Sky veteran|Fly 50 times|Combo 150|Reach a 150 combo
Cloudpedia complete|Discover every species"""

T['it'] = """Trofeo: {a}|Guarda un video: raddoppia il regalo|Guarda un video: raddoppia il regalo di oggi|Guarda un video: triplica il regalo|Sei stato via per {t}|{n} visitatori ti aspettano sull'isola|Una mongolfiera regalo è scesa dal cielo!|Mongolfiera regalo|Record {n}|Combo migliore|Questo meteo la fa crescere al doppio della velocità!|Sfida del giorno
Oggi lo stesso cielo per tutti: {b}|Forziere aperto, torna domani!|Missioni completate: {a} / {b}|Forziere del giorno|Combo {n}|Le piante crescono il 4% più in fretta, arrivano più visitatori|Ogni decorazione fa crescere più in fretta l'isola e attira più visitatori.|Nuova decorazione: {d}.|Decorazioni|Finisce tra|-{n} dal gregge|Previsioni|Lo scatto si ricarica prima
Gocce +{n}%|Piante {el} x2, più Cloudlings {el}|Tutte le piante +{n}%|Mutazioni x{n}|Niente di speciale|I Cloudlings rari appaiono più spesso|Prossimo regalo tra {t}|Regalo pronto!|Tocca il cuore per salutare il visitatore|Classifica|Bronzo|Argento|Oro|Mutazione!|Per un pelo!
Schivate al pelo|Nuovo record!|Nuovo meteo: {w}!|Prossima stella a {n} punti|I visitatori ti hanno lasciato {n} gocce|Apri|Già tua|Regali di fila: {n}|Torna ogni giorno! Un giorno saltato mette solo in pausa la serie.|Trofei|Potenziamenti|Un visitatore è arrivato sull'isola!|{n} è venuto a vedere il tuo giardino!
Un visitatore!|Meteo adesso: {w}|Il cielo è uguale per tutti i giocatori. Cambia ogni 2 ore.|Meteo del cielo|Benvenuto!|Ottieni {n} stelle in volo|Saluta {n} visitatori
Cielo sereno|Acquazzone|Sole pieno|Nevicata|Vento leggero|Temporale|Nebbia|Ora d'oro|Aurora|Arcobaleno
Lanterna|Cassetta delle lettere|Panchina|Aquilone|Fontana|Mulino a vento|Altalena|Arco fiorito
Primo volo|Completa il tuo primo volo|Cinque amici|Scopri 5 specie|Prima fusione|Avvia una fusione nel Nido|Qualcosa di speciale|Trova un Cloudling mutato
Tre stelle|Ottieni 3 stelle in un volo|Combo 50|Raggiungi una combo da 50|Ottimo padrone di casa|Saluta 5 visitatori|Pollice verde|Raccogli 50 piante
Habitué del cielo|Vola 10 volte|Isola livello 3|Porta l'isola al livello 3|Collezionista|Scopri 15 specie|Casa dolce casa|Metti 3 decorazioni
Medaglia d'oro|Vinci l'oro nella Sfida del giorno|Isola livello 6|Porta l'isola al livello 6|Veterano del cielo|Vola 50 volte|Combo 150|Raggiungi una combo da 150
Cloudpedia completa|Scopri tutte le specie"""

T['es'] = """Trofeo: {a}|Mira un vídeo: duplica el regalo|Mira un vídeo: duplica el regalo de hoy|Mira un vídeo: triplica el regalo|Estuviste fuera {t}|{n} visitantes te esperan en la isla|¡Un globo de regalo bajó del cielo!|Globo de regalo|Récord {n}|Mejor combo|¡Este tiempo la hace crecer el doble de rápido!|Desafío del día
Hoy el mismo cielo para todos: {b}|¡Cofre abierto, vuelve mañana!|Misiones hechas: {a} / {b}|Cofre del día|Combo {n}|Las plantas crecen un 4% más rápido, llegan más visitantes|Cada decoración hace crecer más rápido tu isla y atrae más visitantes.|Nueva decoración: {d}.|Decoraciones|Termina en|-{n} de la bandada|Pronóstico|El impulso se recarga antes
Gotas +{n}%|Plantas de {el} x2, más Cloudlings de {el}|Todas las plantas +{n}%|Mutaciones x{n}|Nada especial|Los Cloudlings raros aparecen más a menudo|Próximo regalo en {t}|¡Regalo listo!|Toca el corazón para saludar a tu visitante|Clasificación|Bronce|Plata|Oro|¡Mutación!|¡Por poco!
Esquivas por poco|¡Nuevo récord!|¡Nuevo tiempo: {w}!|Siguiente estrella a {n} puntos|Los visitantes te dejaron {n} gotas|Abrir|Tuya|Regalos seguidos: {n}|¡Vuelve cada día! Un día perdido solo pausa tu serie.|Trofeos|Mejoras|¡Llegó un visitante a tu isla!|¡{n} vino a ver tu jardín!
¡Un visitante!|Tiempo ahora: {w}|El cielo es igual para todos los jugadores. Cambia cada 2 horas.|Tiempo del cielo|¡Bienvenido!|Consigue {n} estrellas en vuelo|Saluda a {n} visitantes
Cielo despejado|Chubasco|Sol radiante|Nevada|Brisa|Tormenta|Niebla|Hora dorada|Aurora|Arcoíris
Farol|Buzón|Banco|Cometa|Fuente|Molino|Columpio|Arco de flores
Primer vuelo|Termina tu primer vuelo|Cinco amigos|Descubre 5 especies|Primera fusión|Inicia una fusión en el Nido|Algo especial|Encuentra un Cloudling mutado
Tres estrellas|Consigue 3 estrellas en un vuelo|Combo 50|Llega a un combo de 50|Buen anfitrión|Saluda a 5 visitantes|Mano verde|Cosecha 50 plantas
Habitual del cielo|Vuela 10 veces|Isla nivel 3|Sube la isla al nivel 3|Coleccionista|Descubre 15 especies|Hogar, dulce hogar|Pon 3 decoraciones
Medalla de oro|Gana el oro en el Desafío del día|Isla nivel 6|Sube la isla al nivel 6|Veterano del cielo|Vuela 50 veces|Combo 150|Llega a un combo de 150
Nubepedia completa|Descubre todas las especies"""

T['pt'] = """Troféu: {a}|Veja um vídeo: dobre o presente|Veja um vídeo: dobre o presente de hoje|Veja um vídeo: triplique o presente|Você ficou fora por {t}|{n} visitantes esperam na sua ilha|Um balão de presente desceu do céu!|Balão de presente|Recorde {n}|Melhor combo|Este clima faz crescer duas vezes mais rápido!|Desafio do dia
Hoje o mesmo céu para todos: {b}|Baú aberto, volte amanhã!|Missões feitas: {a} / {b}|Baú do dia|Combo {n}|Plantas crescem 4% mais rápido, chegam mais visitantes|Cada decoração faz sua ilha crescer mais rápido e atrai mais visitantes.|Nova decoração: {d}.|Decorações|Termina em|-{n} do bando|Previsão|O impulso recarrega mais rápido
Gotas +{n}%|Plantas de {el} x2, mais Cloudlings de {el}|Todas as plantas +{n}%|Mutações x{n}|Nada especial|Cloudlings raros aparecem mais vezes|Próximo presente em {t}|Presente pronto!|Toque no coração para saudar o visitante|Ranking|Bronze|Prata|Ouro|Mutação!|Por pouco!
Desvios por pouco|Novo recorde!|Novo clima: {w}!|Próxima estrela com {n} pontos|Os visitantes deixaram {n} gotas|Abrir|Sua|Presentes seguidos: {n}|Volte todo dia! Um dia perdido só pausa a sequência.|Troféus|Melhorias|Um visitante chegou à sua ilha!|{n} veio ver o seu jardim!
Um visitante!|Clima agora: {w}|O céu é igual para todos os jogadores. Muda a cada 2 horas.|Clima do céu|Bem-vindo!|Ganhe {n} estrelas em voo|Saúde {n} visitantes
Céu limpo|Pancada de chuva|Sol forte|Nevasca leve|Brisa|Tempestade|Névoa|Hora dourada|Aurora|Arco-íris
Lanterna|Caixa de correio|Banco|Pipa|Fonte|Moinho|Balanço|Arco de flores
Primeiro voo|Termine seu primeiro voo|Cinco amigos|Descubra 5 espécies|Primeira fusão|Inicie uma fusão no Ninho|Algo especial|Encontre um Cloudling mutante
Três estrelas|Ganhe 3 estrelas em um voo|Combo 50|Chegue a um combo de 50|Bom anfitrião|Saúde 5 visitantes|Mão verde|Colha 50 plantas
Frequentador do céu|Voe 10 vezes|Ilha nível 3|Leve a ilha ao nível 3|Colecionador|Descubra 15 espécies|Lar, doce lar|Coloque 3 decorações
Medalha de ouro|Ganhe o ouro no Desafio do dia|Ilha nível 6|Leve a ilha ao nível 6|Veterano do céu|Voe 50 vezes|Combo 150|Chegue a um combo de 150
Nuvempédia completa|Descubra todas as espécies"""

T['fr'] = """Trophée : {a}|Regarde une vidéo : double le cadeau|Regarde une vidéo : double le cadeau du jour|Regarde une vidéo : triple le cadeau|Tu étais absent depuis {t}|{n} visiteurs t'attendent sur ton île|Une montgolfière cadeau est descendue du ciel !|Montgolfière cadeau|Record {n}|Meilleur combo|Ce temps la fait pousser deux fois plus vite !|Défi du jour
Aujourd'hui le même ciel pour tous : {b}|Coffre ouvert, reviens demain !|Missions finies : {a} / {b}|Coffre du jour|Combo {n}|Les plantes poussent 4% plus vite, plus de visiteurs|Chaque décoration fait pousser ton île plus vite et attire plus de visiteurs.|Nouvelle décoration : {d}.|Décorations|Se termine dans|-{n} dans la nuée|Prévisions|Le sprint se recharge plus vite
Gouttes +{n}%|Plantes {el} x2, plus de Cloudlings {el}|Toutes les plantes +{n}%|Mutations x{n}|Rien de spécial|Les Cloudlings rares apparaissent plus souvent|Prochain cadeau dans {t}|Cadeau prêt !|Touche le cœur pour accueillir ton visiteur|Classement|Bronze|Argent|Or|Mutation !|De justesse !
Esquives de justesse|Nouveau record !|Nouveau temps : {w} !|Prochaine étoile à {n} points|Les visiteurs t'ont laissé {n} gouttes|Ouvrir|À toi|Cadeaux d'affilée : {n}|Reviens chaque jour ! Un jour manqué met juste ta série en pause.|Trophées|Améliorations|Un visiteur est arrivé sur ton île !|{n} est venu voir ton jardin !
Un visiteur !|Temps actuel : {w}|Le ciel est le même pour tous les joueurs. Il change toutes les 2 heures.|Météo du ciel|Bienvenue !|Gagne {n} étoiles en vol|Accueille {n} visiteurs
Ciel dégagé|Averse|Grand soleil|Chute de neige|Brise|Orage|Brume|Heure dorée|Aurore|Arc-en-ciel
Lanterne|Boîte aux lettres|Banc|Cerf-volant|Fontaine|Moulin à vent|Balançoire|Arche fleurie
Premier vol|Termine ton premier vol|Cinq amis|Découvre 5 espèces|Première fusion|Lance une fusion dans le Nid|Quelque chose de spécial|Trouve un Cloudling muté
Trois étoiles|Gagne 3 étoiles en un vol|Combo 50|Atteins un combo de 50|Bon hôte|Accueille 5 visiteurs|Main verte|Récolte 50 plantes
Habitué du ciel|Vole 10 fois|Île niveau 3|Monte ton île au niveau 3|Collectionneur|Découvre 15 espèces|Douce maison|Pose 3 décorations
Médaille d'or|Gagne l'or au Défi du jour|Île niveau 6|Monte ton île au niveau 6|Vétéran du ciel|Vole 50 fois|Combo 150|Atteins un combo de 150
Nuagepédia complète|Découvre toutes les espèces"""

T['de'] = """Trophäe: {a}|Video ansehen: Geschenk verdoppeln|Video ansehen: heutiges Geschenk verdoppeln|Video ansehen: Geschenk verdreifachen|Du warst {t} weg|{n} Besucher warten auf deiner Insel|Ein Geschenkballon ist vom Himmel geschwebt!|Geschenkballon|Rekord {n}|Beste Kombo|Dieses Wetter lässt sie doppelt so schnell wachsen!|Tagesaufgabe
Heute derselbe Himmel für alle: {b}|Truhe geöffnet, komm morgen wieder!|Missionen erledigt: {a} / {b}|Tagestruhe|Kombo {n}|Pflanzen wachsen 4% schneller, mehr Besucher kommen|Jede Dekoration lässt deine Insel schneller wachsen und lockt mehr Besucher an.|Neue Dekoration: {d}.|Dekorationen|Endet in|-{n} aus dem Schwarm|Vorhersage|Sprint lädt schneller auf
Tropfen +{n}%|{el}-Pflanzen x2, mehr {el}-Cloudlings|Alle Pflanzen +{n}%|Mutationen x{n}|Nichts Besonderes|Seltene Cloudlings erscheinen öfter|Nächstes Geschenk in {t}|Geschenk bereit!|Tippe auf das Herz, um deinen Besuch zu begrüßen|Bestenliste|Bronze|Silber|Gold|Mutation!|Knapp!
Knappe Ausweicher|Neuer Rekord!|Neues Wetter: {w}!|Nächster Stern bei {n} Punkten|Besucher haben dir {n} Tropfen dagelassen|Öffnen|Gehört dir|Geschenke in Folge: {n}|Komm jeden Tag! Ein verpasster Tag pausiert nur deine Serie.|Trophäen|Verbesserungen|Ein Besucher ist auf deiner Insel angekommen!|{n} ist zu deinem Garten gekommen!
Besuch!|Wetter jetzt: {w}|Der Himmel ist für alle Spieler gleich. Er wechselt alle 2 Stunden.|Himmelswetter|Willkommen!|Hol {n} Sterne im Flug|Begrüße {n} Besucher
Klarer Himmel|Regenschauer|Sonnenschein|Schneefall|Leichte Brise|Gewitter|Nebel|Goldene Stunde|Polarlicht|Regenbogen
Laterne|Briefkasten|Bank|Drachen|Brunnen|Windmühle|Schaukel|Blumenbogen
Erster Flug|Beende deinen ersten Flug|Fünf Freunde|Entdecke 5 Arten|Erste Fusion|Starte eine Fusion im Nest|Etwas Besonderes|Finde ein mutiertes Cloudling
Drei Sterne|Hol 3 Sterne in einem Flug|Kombo 50|Erreiche eine 50er-Kombo|Guter Gastgeber|Begrüße 5 Besucher|Grüner Daumen|Ernte 50 Pflanzen
Himmelsstammgast|Fliege 10-mal|Insel-Level 3|Bring die Insel auf Level 3|Sammler|Entdecke 15 Arten|Trautes Heim|Stelle 3 Dekorationen auf
Goldmedaille|Hol Gold in der Tagesaufgabe|Insel-Level 6|Bring die Insel auf Level 6|Himmelsveteran|Fliege 50-mal|Kombo 150|Erreiche eine 150er-Kombo
Wolkenpedia komplett|Entdecke alle Arten"""

T['tr'] = """Kupa: {a}|Video izle: hediyeyi ikiye katla|Video izle: bugünün hediyesini ikiye katla|Video izle: hediyeyi üçe katla|{t} boyunca uzaktaydın|Adanda {n} ziyaretçi bekliyor|Gökyüzünden bir hediye balonu indi!|Hediye balonu|Rekor {n}|En iyi kombo|Bu hava onu iki kat hızlı büyütüyor!|Günlük meydan okuma
Bugün herkes için aynı gökyüzü: {b}|Sandık açıldı, yarın tekrar gel!|Tamamlanan görevler: {a} / {b}|Günlük sandık|Kombo {n}|Bitkiler %4 daha hızlı büyür, daha çok ziyaretçi gelir|Her süs adanı daha hızlı büyütür ve daha çok ziyaretçi çeker.|Yeni süs: {d}.|Süsler|Bitmesine|Sürüden -{n}|Tahmin|Atılma daha hızlı dolar
Damla +%{n}|{el} bitkileri x2, daha çok {el} Cloudling|Tüm bitkiler +%{n}|Mutasyon x{n}|Özel bir şey yok|Nadir Cloudlingler daha sık çıkar|Sonraki hediye {t} sonra|Hediye hazır!|Ziyaretçini selamlamak için kalbe dokun|Sıralama|Bronz|Gümüş|Altın|Mutasyon!|Kıl payı!
Kıl payı kaçışlar|Yeni rekor!|Yeni hava: {w}!|Sonraki yıldız {n} puanda|Ziyaretçiler sana {n} damla bıraktı|Aç|Senin|Art arda hediye: {n}|Her gün gel! Kaçırılan bir gün seriyi yalnızca duraklatır.|Kupalar|Geliştirmeler|Adana bir ziyaretçi geldi!|{n} bahçeni görmeye geldi!
Bir ziyaretçi!|Şu anki hava: {w}|Gökyüzü tüm oyuncular için aynı. Her 2 saatte bir değişir.|Gökyüzü havası|Hoş geldin!|Uçuşta {n} yıldız kazan|{n} ziyaretçiyi selamla
Açık hava|Sağanak|Güneşli|Kar yağışı|Esinti|Fırtına|Sis|Altın saat|Kutup ışığı|Gökkuşağı
Fener|Posta kutusu|Bank|Uçurtma|Çeşme|Yel değirmeni|Salıncak|Çiçek kemeri
İlk uçuş|İlk uçuşunu bitir|Beş arkadaş|5 tür keşfet|İlk birleşme|Yuvada bir birleşme başlat|Özel bir şey|Mutasyonlu bir Cloudling bul
Üç yıldız|Bir uçuşta 3 yıldız kazan|Kombo 50|50'lik komboya ulaş|İyi ev sahibi|5 ziyaretçiyi selamla|Yeşil parmaklar|50 bitki hasat et
Gökyüzü müdavimi|10 kez uç|Ada seviyesi 3|Adayı 3. seviyeye çıkar|Koleksiyoncu|15 tür keşfet|Evim güzel evim|3 süs yerleştir
Altın madalya|Günlük meydan okumada altın kazan|Ada seviyesi 6|Adayı 6. seviyeye çıkar|Gökyüzü gazisi|50 kez uç|Kombo 150|150'lik komboya ulaş
Bulutpedi tamam|Tüm türleri keşfet"""

T['ru'] = """Трофей: {a}|Посмотреть видео: удвоить подарок|Посмотреть видео: удвоить сегодняшний подарок|Посмотреть видео: утроить подарок|Тебя не было: {t}|На острове ждут гостей: {n}|С неба спустился воздушный шар с подарком!|Шар с подарком|Рекорд {n}|Лучшее комбо|Эта погода ускоряет рост вдвое!|Задание дня
Сегодня у всех одно небо: {b}|Сундук открыт, приходи завтра!|Задания выполнены: {a} / {b}|Сундук дня|Комбо {n}|Растения растут на 4% быстрее, гостей больше|Каждое украшение ускоряет рост на острове и привлекает больше гостей.|Новое украшение: {d}.|Украшения|Закончится через|Из стаи улетело: {n}|Прогноз|Рывок заряжается быстрее
Капли +{n}%|Растения стихии «{el}» x2, больше облачат этой стихии|Все растения +{n}%|Мутации x{n}|Ничего особенного|Редкие облачата встречаются чаще|Следующий подарок через {t}|Подарок готов!|Нажми на сердце, чтобы встретить гостя|Таблица рекордов|Бронза|Серебро|Золото|Мутация!|Чуть-чуть!
Уклонения впритык|Новый рекорд!|Новая погода: {w}!|Следующая звезда: {n} очков|Гости оставили тебе капли: {n}|Открыть|Есть|Подарков подряд: {n}|Заходи каждый день! Пропущенный день только ставит серию на паузу.|Трофеи|Улучшения|На остров прилетел гость!|{n} прилетел посмотреть на твой сад!
Гость!|Погода сейчас: {w}|Небо одинаково для всех игроков. Оно меняется каждые 2 часа.|Погода в небе|Добро пожаловать!|Получи звёзд в полёте: {n}|Встреть гостей: {n}
Ясное небо|Ливень|Солнечно|Снегопад|Ветерок|Гроза|Туман|Золотой час|Северное сияние|Радуга
Фонарь|Почтовый ящик|Скамейка|Воздушный змей|Фонтан|Мельница|Качели|Цветочная арка
Первый полёт|Закончи первый полёт|Пять друзей|Открой 5 видов|Первое слияние|Начни слияние в Гнезде|Что-то особенное|Найди облачонка с мутацией
Три звезды|Получи 3 звезды за полёт|Комбо 50|Набери комбо 50|Радушный хозяин|Встреть 5 гостей|Зелёные руки|Собери 50 растений
Завсегдатай неба|Слетай 10 раз|Остров, уровень 3|Подними остров до уровня 3|Коллекционер|Открой 15 видов|Дом, милый дом|Поставь 3 украшения
Золотая медаль|Возьми золото в задании дня|Остров, уровень 6|Подними остров до уровня 6|Ветеран неба|Слетай 50 раз|Комбо 150|Набери комбо 150
Облакопедия собрана|Открой все виды"""

ok = True
for lang, text in T.items():
    vals = [v.strip() for v in re.split(r'[|\n]', text) if v.strip() != '' or False]
    if len(vals) != len(KEYS):
        print(lang, 'count', len(vals), 'expected', len(KEYS)); ok = False; continue
    path = os.path.join(ROOT, lang + '.json')
    d = json.load(open(path, encoding='utf8'))
    for k, v in zip(KEYS, vals):
        d[k] = v
    json.dump(d, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
# placeholder check against English
en = json.load(open(os.path.join(ROOT, 'en.json'), encoding='utf8'))
for lang in T:
    d = json.load(open(os.path.join(ROOT, lang + '.json'), encoding='utf8'))
    for k in en:
        if k not in d: print(lang, 'missing', k); ok = False
        elif sorted(set(re.findall(r'\{\w+\}', en[k]))) != sorted(set(re.findall(r'\{\w+\}', d[k]))): print(lang, 'placeholder', k, d[k]); ok = False
print('ok' if ok else 'PROBLEMS', len(en), 'keys')
sys.exit(0 if ok else 1)
