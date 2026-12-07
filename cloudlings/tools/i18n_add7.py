import json, sys, collections
root = sys.argv[1]
K = ['isles','isle_meadow','isle_frost','isle_dune','isle_lagoon','isle_star','isled_meadow','isled_frost','isled_dune','isled_lagoon','isled_star',
 'isleBoost','isleHome','isleHere','isleGo','isleBeds','isleBought','isleInfo','myRecords','worldRank','rankLocal',
 'loreTap','loreStory','loreTrait','loreLikes','loreFact','loreHome','loreHow','loreHowFly','loreHowFuse','loreHowLegend','loreHowEvent','lorePlant','loreSize','loreForms','loreOwned','loreBack','formNormal']
T = {
'it': ["Isole","Isola Prato","Isola Brina","Oasi delle Dune","Atollo della Marea","Isola delle Stelle",
 "La tua prima casa tra le nuvole: prati, fiori e una cascata.","Neve soffice, igloo e cristalli di ghiaccio che brillano.","Sabbia dorata, palme e un'oasi fresca sotto il sole.","Spiagge, coralli e un piccolo molo sul mare di nuvole.","Pietra viola, funghi luminosi e un anello di stelle.",
 "Piante {a} e {b}: +{n}% di crescita","Casa tua: qui vanno le decorazioni","Sei qui","Vai","Aiuole {n} · pronte {r}","Nuova isola: {n}!",
 "Ogni isola ha le sue aiuole e il suo aspetto. Le piante crescono su tutte le isole, anche quando non le guardi.",
 "I tuoi record","Classifica mondiale","La classifica mondiale non è disponibile su questo sito: batti i tuoi record!",
 "Tocca un Cloudling scoperto per leggere la sua scheda","La sua storia","Carattere","Cosa ama","Lo sapevi?","Dove vive","Come trovarlo","In volo nei cieli","Fusione: {a} + {b}","Fusione rara di Cloudlings non comuni","Evento: {e}","Fa crescere","Altezza e peso","Forme trovate","Ne hai","Torna alla Cloudpedia","Normale"],
'en': ["Islands","Meadow Isle","Frost Isle","Dune Oasis","Tide Atoll","Star Isle",
 "Your first home in the clouds: meadows, flowers and a waterfall.","Soft snow, an igloo and sparkling ice crystals.","Golden sand, palm trees and a cool oasis under the sun.","Beaches, corals and a little pier on the sea of clouds.","Violet stone, glowing mushrooms and a ring of stars.",
 "{a} and {b} plants: +{n}% growth","Your home: decorations go here","You are here","Go","Beds {n} · ready {r}","New island: {n}!",
 "Every island has its own garden beds and its own look. Plants grow on all islands, even when you are not looking.",
 "Your records","World leaderboard","The world leaderboard is not available on this site: beat your own records!",
 "Tap a discovered Cloudling to read its card","Its story","Personality","Loves","Did you know?","Lives in","How to find it","Flying in the skies","Fusion: {a} + {b}","Rare fusion of uncommon Cloudlings","Event: {e}","Grows","Height and weight","Forms found","You have","Back to the Cloudpedia","Normal"],
'es': ["Islas","Isla Pradera","Isla Escarcha","Oasis de las Dunas","Atolón de la Marea","Isla de las Estrellas",
 "Tu primer hogar entre las nubes: prados, flores y una cascada.","Nieve blanda, un iglú y cristales de hielo que brillan.","Arena dorada, palmeras y un oasis fresco bajo el sol.","Playas, corales y un pequeño muelle en el mar de nubes.","Piedra violeta, setas luminosas y un anillo de estrellas.",
 "Plantas de {a} y {b}: +{n}% de crecimiento","Tu hogar: aquí van las decoraciones","Estás aquí","Ir","Parcelas {n} · listas {r}","¡Nueva isla: {n}!",
 "Cada isla tiene sus parcelas y su aspecto. Las plantas crecen en todas las islas, aunque no las mires.",
 "Tus récords","Clasificación mundial","La clasificación mundial no está disponible en este sitio: ¡supera tus récords!",
 "Toca un Cloudling descubierto para leer su ficha","Su historia","Carácter","Le encanta","¿Sabías que...?","Dónde vive","Cómo encontrarlo","Volando por los cielos","Fusión: {a} + {b}","Fusión rara de Cloudlings poco comunes","Evento: {e}","Hace crecer","Altura y peso","Formas encontradas","Tienes","Volver a la Cloudpedia","Normal"],
'pt': ["Ilhas","Ilha do Prado","Ilha da Geada","Oásis das Dunas","Atol da Maré","Ilha das Estrelas",
 "O teu primeiro lar nas nuvens: prados, flores e uma cascata.","Neve fofa, um iglu e cristais de gelo a brilhar.","Areia dourada, palmeiras e um oásis fresco ao sol.","Praias, corais e um pequeno cais no mar de nuvens.","Pedra violeta, cogumelos luminosos e um anel de estrelas.",
 "Plantas de {a} e {b}: +{n}% de crescimento","A tua casa: as decorações ficam aqui","Estás aqui","Ir","Canteiros {n} · prontos {r}","Nova ilha: {n}!",
 "Cada ilha tem os seus canteiros e o seu aspeto. As plantas crescem em todas as ilhas, mesmo quando não estás a ver.",
 "Os teus recordes","Classificação mundial","A classificação mundial não está disponível neste site: bate os teus recordes!",
 "Toca num Cloudling descoberto para ler a sua ficha","A sua história","Personalidade","Adora","Sabias que...?","Onde vive","Como encontrar","A voar pelos céus","Fusão: {a} + {b}","Fusão rara de Cloudlings incomuns","Evento: {e}","Faz crescer","Altura e peso","Formas encontradas","Tens","Voltar à Cloudpedia","Normal"],
'fr': ["Îles","Île des Prés","Île du Givre","Oasis des Dunes","Atoll des Marées","Île des Étoiles",
 "Ta première maison dans les nuages : prés, fleurs et une cascade.","Neige douce, un igloo et des cristaux de glace scintillants.","Sable doré, palmiers et une oasis fraîche sous le soleil.","Plages, coraux et un petit ponton sur la mer de nuages.","Pierre violette, champignons lumineux et un anneau d'étoiles.",
 "Plantes {a} et {b} : +{n} % de croissance","Ta maison : les décorations vont ici","Tu es ici","Aller","Parterres {n} · prêts {r}","Nouvelle île : {n} !",
 "Chaque île a ses parterres et son style. Les plantes poussent sur toutes les îles, même quand tu ne les regardes pas.",
 "Tes records","Classement mondial","Le classement mondial n'est pas disponible sur ce site : bats tes propres records !",
 "Touche un Cloudling découvert pour lire sa fiche","Son histoire","Caractère","Il adore","Le savais-tu ?","Où il vit","Comment le trouver","En volant dans les ciels","Fusion : {a} + {b}","Fusion rare de Cloudlings peu communs","Événement : {e}","Fait pousser","Taille et poids","Formes trouvées","Tu en as","Retour à la Cloudpedia","Normal"],
'de': ["Inseln","Wieseninsel","Frostinsel","Dünen-Oase","Gezeiten-Atoll","Sterneninsel",
 "Dein erstes Zuhause in den Wolken: Wiesen, Blumen und ein Wasserfall.","Weicher Schnee, ein Iglu und funkelnde Eiskristalle.","Goldener Sand, Palmen und eine kühle Oase in der Sonne.","Strände, Korallen und ein kleiner Steg am Wolkenmeer.","Violetter Stein, leuchtende Pilze und ein Ring aus Sternen.",
 "{a}- und {b}-Pflanzen: +{n} % Wachstum","Dein Zuhause: hier stehen die Dekorationen","Du bist hier","Hin","Beete {n} · bereit {r}","Neue Insel: {n}!",
 "Jede Insel hat eigene Beete und ein eigenes Aussehen. Die Pflanzen wachsen auf allen Inseln, auch wenn du nicht hinschaust.",
 "Deine Rekorde","Weltrangliste","Die Weltrangliste ist auf dieser Seite nicht verfügbar: Schlag deine eigenen Rekorde!",
 "Tippe auf ein entdecktes Cloudling, um seine Karte zu lesen","Seine Geschichte","Charakter","Liebt","Schon gewusst?","Lebt in","So findest du es","Beim Fliegen in den Himmeln","Fusion: {a} + {b}","Seltene Fusion ungewöhnlicher Cloudlings","Event: {e}","Lässt wachsen","Größe und Gewicht","Gefundene Formen","Du hast","Zurück zur Cloudpedia","Normal"],
'tr': ["Adalar","Çayır Adası","Ayaz Adası","Kum Tepesi Vahası","Gelgit Mercan Adası","Yıldız Adası",
 "Bulutlardaki ilk evin: çayırlar, çiçekler ve bir şelale.","Yumuşak kar, bir iglo ve parıldayan buz kristalleri.","Altın kum, palmiyeler ve güneşin altında serin bir vaha.","Kumsallar, mercanlar ve bulut denizinde küçük bir iskele.","Mor taş, parlayan mantarlar ve bir yıldız halkası.",
 "{a} ve {b} bitkileri: %{n} daha hızlı büyür","Evin: süsler burada durur","Buradasın","Git","Tarhlar {n} · hazır {r}","Yeni ada: {n}!",
 "Her adanın kendi tarhları ve görünümü var. Bitkiler sen bakmasan da tüm adalarda büyür.",
 "Rekorların","Dünya sıralaması","Bu sitede dünya sıralaması yok: kendi rekorlarını kır!",
 "Kartını okumak için keşfettiğin bir Cloudling'e dokun","Hikâyesi","Karakteri","Sevdikleri","Biliyor muydun?","Yaşadığı yer","Nasıl bulunur","Gökyüzünde uçarken","Birleştirme: {a} + {b}","Nadir Cloudling'lerin nadir birleşimi","Etkinlik: {e}","Büyüttüğü bitki","Boy ve ağırlık","Bulunan biçimler","Sende olan","Cloudpedia'ya dön","Normal"],
'ru': ["Острова","Луговой остров","Морозный остров","Оазис дюн","Атолл приливов","Звёздный остров",
 "Твой первый дом в облаках: луга, цветы и водопад.","Мягкий снег, иглу и сверкающие кристаллы льда.","Золотой песок, пальмы и прохладный оазис под солнцем.","Пляжи, кораллы и маленький причал у моря облаков.","Фиолетовый камень, светящиеся грибы и кольцо звёзд.",
 "Растения «{a}» и «{b}»: рост +{n}%","Твой дом: здесь стоят украшения","Ты здесь","Лететь","Грядки {n} · готово {r}","Новый остров: {n}!",
 "У каждого острова свои грядки и свой вид. Растения растут на всех островах, даже когда ты на них не смотришь.",
 "Твои рекорды","Мировая таблица","Мировая таблица на этом сайте недоступна: побей свои рекорды!",
 "Нажми на открытого Cloudling, чтобы прочитать его карточку","Его история","Характер","Любит","А ты знал?","Где живёт","Как найти","В полёте по небесам","Слияние: {a} + {b}","Редкое слияние необычных Cloudlings","Событие: {e}","Выращивает","Рост и вес","Найдено форм","У тебя","Назад в Cloudpedia","Обычный"],
}
for lang, vals in T.items():
    assert len(vals) == len(K), (lang, len(vals))
    p = f'{root}/data/i18n/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in zip(K, vals): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
    open(p, 'a').write('\n')
print('ok')
