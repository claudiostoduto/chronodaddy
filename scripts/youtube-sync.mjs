/**
 * Sincronizza il canale YouTube con il sito.
 *
 *  - ogni video lungo diventa un articolo in _posts/ (titolo, testo dalla descrizione, foto, tag)
 *  - ogni Short finisce in _data/shorts.json, da cui nascono il carosello e la pagina /shorts/
 *
 * Se su YouTube cambi titolo, descrizione o tag, l'articolo si aggiorna da solo.
 * Se esiste _testi/<videoId>.md, quel testo viene aggiunto sotto la descrizione e non si perde mai.
 * Per modificare un articolo a mano, togli la riga `auto: true`: lo script non lo tocca più.
 *
 * Richiede i secret YT_API_KEY e YT_CHANNEL_ID.
 */
import fs from "node:fs";
import path from "node:path";
import { cleanTitle, bestThumb, romeDate, slugify, updatePost } from "./youtube-text.mjs";

const { YT_API_KEY: apiKey, YT_CHANNEL_ID: channelId } = process.env;
if (!apiKey || !channelId) {
  console.error("❌ Mancano YT_API_KEY o YT_CHANNEL_ID (Settings → Secrets and variables → Actions).");
  process.exit(1);
}

const POSTS = "_posts";
const TEXTS = "_testi";
const SHORTS = path.join("_data", "shorts.json");

async function api(resource, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  for (const [k, v] of Object.entries({ ...params, key: apiKey })) url.searchParams.set(k, v);
  const res = await fetch(url);
  if (!res.ok) {
    // l'indirizzo contiene la chiave: non va mai scritto nei log
    const err = new Error(`YouTube API ${resource}: ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function playlistVideoIds(playlistId) {
  const ids = [];
  let pageToken = "";
  do {
    const page = await api("playlistItems", {
      part: "contentDetails",
      maxResults: 50,
      playlistId,
      ...(pageToken && { pageToken }),
    });
    ids.push(...page.items.map((i) => i.contentDetails.videoId));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return ids;
}

// Ogni canale ha playlist automatiche: UU… = tutti i caricamenti, UUSH… = solo gli Short.
const suffix = channelId.slice(2);
const allIds = [...new Set(await playlistVideoIds(`UU${suffix}`))];
const shortIds = new Set(await playlistVideoIds(`UUSH${suffix}`));
if (!allIds.length) throw new Error("Nessun video ricevuto: non modifico il sito.");

const videos = [];
for (let i = 0; i < allIds.length; i += 50) {
  const page = await api("videos", {
    part: "snippet,contentDetails,status",
    id: allIds.slice(i, i + 50).join(","),
    maxResults: 50,
  });
  videos.push(...page.items);
}
const ready = videos.filter(
  (v) => v.status.privacyStatus === "public" && v.snippet.liveBroadcastContent === "none"
);

// Post già presenti, riconosciuti dal videoId: il nome del file (e quindi l'indirizzo) non cambia mai.
const existing = new Map();
for (const file of fs.readdirSync(POSTS).filter((f) => f.endsWith(".md"))) {
  const text = fs.readFileSync(path.join(POSTS, file), "utf8");
  const id = text.match(/^videoId: "([^"]+)"/m)?.[1];
  if (id) existing.set(id, { file, text });
}

const count = { nuovi: 0, aggiornati: 0, short: 0 };

for (const v of ready.filter((v) => !shortIds.has(v.id))) {
  const old = existing.get(v.id);
  // I post del vecchio script si riconoscono dal commento e vengono convertiti.
  const legacy = old?.text.includes("Questo post è stato generato automaticamente");
  if (old && !legacy && !/^auto: true$/m.test(old.text)) continue;

  const date = old?.file.slice(0, 10) ?? romeDate(v.snippet.publishedAt);
  const file = old?.file ?? `${date}-${slugify(v.snippet.title) || v.id.toLowerCase()}.md`;
  const target = path.join(POSTS, file);
  if (!old && fs.existsSync(target)) {
    throw new Error(`Esiste già ${target} per un altro video`);
  }
  const extraFile = path.join(TEXTS, `${v.id}.md`);
  const extra = fs.existsSync(extraFile) ? fs.readFileSync(extraFile, "utf8") : "";
  const text = updatePost(v, { date, extra, old: old?.text, today: romeDate(new Date()) });
  if (text === old?.text) continue;
  fs.writeFileSync(target, text);
  count[old ? "aggiornati" : "nuovi"]++;
}

// Gli Short non hanno più un articolo proprio.
for (const id of shortIds) {
  const old = existing.get(id);
  if (old) fs.rmSync(path.join(POSTS, old.file));
}

const shorts = ready
  .filter((v) => shortIds.has(v.id))
  .sort((a, b) => b.snippet.publishedAt.localeCompare(a.snippet.publishedAt))
  .map((v) => ({
    id: v.id,
    title: cleanTitle(v.snippet.title),
    date: romeDate(v.snippet.publishedAt),
    thumbnail: bestThumb(v.snippet.thumbnails),
  }));
count.short = shorts.length;
fs.mkdirSync("_data", { recursive: true });
fs.writeFileSync(SHORTS, JSON.stringify(shorts, null, 2) + "\n");

console.log("✅ Sincronizzato:", count);
