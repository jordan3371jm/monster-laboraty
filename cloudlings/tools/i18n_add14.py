import json, sys, collections
# v2.12: the message shown when the game cannot start (no 3D graphics in the browser)
root = sys.argv[1]
K = ['bootFail', 'retry']
T = {
'en': ["Cloudlings could not start in this browser. Try again, or open the game in another browser.", "Try again"],
'it': ["Cloudlings non è riuscito ad avviarsi in questo browser. Riprova, oppure apri il gioco in un altro browser.", "Riprova"],
'es': ["Cloudlings no ha podido iniciarse en este navegador. Inténtalo de nuevo o abre el juego en otro navegador.", "Reintentar"],
'pt': ["Cloudlings não conseguiu iniciar neste navegador. Tente de novo ou abra o jogo em outro navegador.", "Tentar de novo"],
'fr': ["Cloudlings n'a pas pu démarrer dans ce navigateur. Réessaie, ou ouvre le jeu dans un autre navigateur.", "Réessayer"],
'de': ["Cloudlings konnte in diesem Browser nicht starten. Versuche es erneut oder öffne das Spiel in einem anderen Browser.", "Erneut versuchen"],
'tr': ["Cloudlings bu tarayıcıda başlatılamadı. Tekrar dene ya da oyunu başka bir tarayıcıda aç.", "Tekrar dene"],
'ru': ["Не удалось запустить Cloudlings в этом браузере. Попробуй ещё раз или открой игру в другом браузере.", "Ещё раз"],
}
for lang, vals in T.items():
    assert len(vals) == len(K), (lang, len(vals))
    p = f'{root}/data/i18n/{lang}.json'
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    for k, v in zip(K, vals): d[k] = v
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
print('ok')
