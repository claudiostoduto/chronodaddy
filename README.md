# chronodaddy.it

Sito Jekyll pubblicato con GitHub Pages. Si aggiorna da solo dal canale YouTube.

- `.github/workflows/youtube-to-posts.yml` parte ogni ora ed esegue `scripts/youtube-sync.mjs`.
- Ogni **video** diventa un articolo in `_posts/`: titolo, testo dalla descrizione, foto e tag.
- Ogni **Short** finisce in `_data/shorts.json`, da cui nascono il carosello in home e `/shorts/`.
- Se cambi titolo, descrizione o tag su YouTube, l'articolo si aggiorna.
- Per modificare un articolo a mano, togli la riga `auto: true` in cima al file: non verrà più riscritto.

Servono i secret `YT_API_KEY` e `YT_CHANNEL_ID`. Prove dello script: `npm test`.
