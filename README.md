# chronodaddy.it

Sito Jekyll pubblicato con GitHub Pages. Si aggiorna da solo dal canale YouTube.

- `.github/workflows/youtube-to-posts.yml` parte ogni ora ed esegue `scripts/youtube-sync.mjs`.
- Ogni **video** diventa un articolo in `_posts/`: titolo, testo dalla descrizione, foto e tag.
- Ogni **Short** finisce in `_data/shorts.json`, da cui nascono il carosello in home e `/shorts/`.
- Se cambi titolo, descrizione o tag su YouTube, l'articolo si aggiorna.
- Per aggiungere un testo tuo a un articolo, scrivilo in `_testi/<id del video>.md` (l'id è la parte dopo `watch?v=`). Resta anche quando l'articolo si aggiorna da YouTube, e il primo paragrafo diventa il riassunto per Google (massimo 155 caratteri). In questi testi non vanno mai messi prezzi, compleanni o altri dettagli personali.
- Per bloccare del tutto un articolo e modificarlo a mano, togli la riga `auto: true` in cima al file: non verrà più riscritto.

I prodotti della vetrina Amazon in home si aggiungono e si tolgono in `_data/vetrina.yml`: le istruzioni sono in cima al file. Niente prezzi e niente foto prese da Amazon.

## Annunci su Telegram

`.github/workflows/telegram.yml` annuncia sul canale [@chronodaddy](https://t.me/chronodaddy) ogni nuovo Short («Orologio del Giorno») e ogni nuovo video, con due messaggi diversi. I testi sono in `scripts/telegram-text.mjs`, l'elenco di quelli già annunciati in `_data/telegram.json`. Serve il secret `TELEGRAM_BOT_TOKEN`: senza, non parte nulla. La domenica pomeriggio un giro resta acceso fino all'uscita del video delle 19:30.

## Secret e prove

Servono i secret `YT_API_KEY` e `YT_CHANNEL_ID`. Prove dello script: `npm test`.
