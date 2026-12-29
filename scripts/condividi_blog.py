"""Annuncia su Telegram un nuovo articolo del blog.

Lo avvia .github/workflows/condividi-blog.yml, chiamato da notion.yml quando
esce un articolo nuovo. Con PROVA=true mostra il testo senza pubblicare nulla.
"""
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

import yaml

SITO = "https://chronodaddy.it"
# Evita raffiche quando si pubblicano molti articoli insieme o si recupera l'archivio.
MAX_ARTICOLI = 3
MAX_GIORNI = 7
ATTESA_SITO = 15 * 60


def richiesta(url, dati=None):
    req = urllib.request.Request(url, data=dati, headers={
        "User-Agent": "chronodaddy-condivisione/1.0", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        # L'indirizzo di Telegram contiene il token: non va mai stampato.
        raise RuntimeError(f"HTTP {e.code}: {e.read().decode(errors='replace')[:300]}") from None


def leggi(percorso):
    testo = Path(percorso).read_text(encoding="utf-8")
    m = re.match(r"---\s*\n(.*?)\n---\s*(?:\n|$)", testo, re.S)
    nome = re.match(r"(\d{4}-\d\d-\d\d)-(.+)\.md$", Path(percorso).name)
    if not m or not nome:
        raise ValueError(f"{percorso}: intestazione o nome del file non validi")
    fm = yaml.safe_load(m[1]) or {}
    return {
        "titolo": str(fm.get("title") or nome[2]).strip(),
        "sommario": " ".join(str(fm.get("excerpt") or "").split()),
        "url": SITO + urllib.request.quote(fm.get("permalink") or f"/blog/{nome[0][:-3]}/", safe="/%"),
        "giorno": date.fromisoformat(str(fm.get("date") or nome[1])[:10]),
        "pubblico": fm.get("published", True) is not False,
    }


def messaggio(p):
    parti = ["📝 <b>Nuovo articolo sul blog</b>", f"<b>{html.escape(p['titolo'], quote=False)}</b>",
             html.escape(p["sommario"], quote=False),
             f'<a href="{html.escape(p["url"])}">Leggi l\'articolo</a>']
    return "\n\n".join(x for x in parti if x)


def attendi_online(url):
    fine = time.monotonic() + ATTESA_SITO
    while True:
        try:
            richiesta(url)
            return
        except (RuntimeError, OSError) as e:
            if time.monotonic() > fine:
                raise RuntimeError(f"{url} non è online: {e}") from None
            time.sleep(20)


def main():
    p = leggi(os.environ["POST"])
    if os.environ.get("PROVA") == "true":
        print(messaggio(p))
        return 0
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    if not token:
        print("::warning::TELEGRAM_BOT_TOKEN non è impostato: annuncio saltato")
        return 0
    attendi_online(p["url"])
    richiesta(f"https://api.telegram.org/bot{token}/sendMessage", json.dumps({
        "chat_id": "@chronodaddy", "text": messaggio(p), "parse_mode": "HTML",
        "link_preview_options": {"url": p["url"], "prefer_large_media": True},
    }).encode())
    print(f"Annunciato {p['url']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
