# chronodaddy.it

Sito Jekyll pubblicato con GitHub Pages. Si aggiorna da solo dal canale YouTube.

- `.github/workflows/youtube-to-posts.yml` parte ogni ora ed esegue `scripts/youtube-sync.mjs`.
- Ogni **video** diventa un articolo in `_posts/`: titolo, testo dalla descrizione, foto e tag.
- Ogni **Short** finisce in `_data/shorts.json`, da cui nascono il carosello in home e `/shorts/`.
- Se cambi titolo, descrizione o tag su YouTube, l'articolo si aggiorna.
- Per aggiungere un testo tuo a un articolo, scrivilo in `_testi/<id del video>.md` (l'id è la parte dopo `watch?v=`). Resta anche quando l'articolo si aggiorna da YouTube, e il primo paragrafo diventa il riassunto per Google (massimo 155 caratteri). In questi testi non vanno mai messi prezzi, compleanni o altri dettagli personali.
- La riga `last_modified_at` di un articolo è la data che Google legge nella sitemap: lo script la aggiorna da solo quando cambia il testo. In `contatti`, `media-kit` e `mercatino` (cartella `_pages/`) va cambiata a mano se modifichi la pagina.
- Per bloccare del tutto un articolo e modificarlo a mano, togli la riga `auto: true` in cima al file: non verrà più riscritto.

I prodotti della vetrina Amazon in home si aggiungono e si tolgono in `_data/vetrina.yml`: le istruzioni sono in cima al file. Niente prezzi e niente foto prese da Amazon.

## Blog

Gli articoli del blog si scrivono in Notion, nel database «Blog Chronodaddy», con lo stesso metodo di nomar.in: lo Stato «Da pubblicare» manda l'articolo sul sito, «Da ritirare» lo toglie.

- `.github/workflows/notion.yml` controlla Notion più volte all'ora ed esegue `scripts/notion_blog.py`, che scrive in `_blog/` e in `assets/blog/`. Un articolo modificato qui su GitHub viene copiato in Notion.
- Un articolo nuovo viene annunciato su Telegram da `.github/workflows/condividi-blog.yml`.
- Serve il secret `NOTION_TOKEN`: il token di una connessione interna di Notion con accesso al database. Senza, non parte nulla.
- I file di `_blog/` che iniziano con `_` sono bozze ignorate dal sito.

## Foto da Instagram

`.github/workflows/instagram.yml` parte due volte al giorno (e le foto si controllano anche a ogni giro di `youtube-to-posts.yml`) e copia in `assets/instagram/` le ultime foto pubbliche di @chronodaddy, lette da [Behold](https://behold.so) con il codice `instagram_feed` di `_config.yml`. Reel e didascalie restano fuori. Il sito tiene le 12 foto più recenti. Una foto cancellata da Instagram sparisce da sola solo se è tra gli ultimi post: per le più vecchie, togli la sua voce da `_data/instagram.json`.

## Annunci su Telegram

`.github/workflows/telegram.yml` annuncia sul canale [@chronodaddy](https://t.me/chronodaddy) ogni nuovo Short («Orologio del Giorno») e ogni nuovo video, con due messaggi diversi. I testi sono in `scripts/telegram-text.mjs`, l'elenco di quelli già annunciati in `_data/telegram.json`. Serve il secret `TELEGRAM_BOT_TOKEN`: senza, non parte nulla. La domenica pomeriggio un giro resta acceso fino all'uscita del video delle 19:30.

## Secret e prove

Servono i secret `YT_API_KEY` e `YT_CHANNEL_ID`. Prove dello script: `npm test`.
