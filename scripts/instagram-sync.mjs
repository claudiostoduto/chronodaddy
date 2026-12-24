// Porta sul sito le ultime foto pubbliche di Instagram, lette dal feed JSON di Behold.
// Le foto vengono copiate in assets/instagram/, così chi visita il sito non contatta altri servizi.
import fs from "node:fs";
import path from "node:path";
import { mergePhotos } from "./instagram-feed.mjs";

const DATA = path.join("_data", "instagram.json");
const DIR = path.join("assets", "instagram");
const ACCOUNT = "chronodaddy";

const feedId = fs.readFileSync("_config.yml", "utf8").match(/^instagram_feed:\s*"([A-Za-z0-9]+)"/m)?.[1];
if (!feedId) {
  console.log("instagram_feed è vuoto in _config.yml: non faccio nulla.");
  process.exit(0);
}

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${new URL(url).host}: risposta ${res.status}`);
  return res;
}

const feed = await (await get(`https://feeds.behold.so/${feedId}`)).json();
if (feed.username !== ACCOUNT) throw new Error(`Il feed non è di @${ACCOUNT}: non modifico il sito.`);
if (!feed.posts?.length) throw new Error("Nessun post ricevuto: non modifico il sito.");

const saved = fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, "utf8")) : [];
fs.mkdirSync(DIR, { recursive: true });

const photos = [];
for (const { src, ...p } of mergePhotos(saved, feed)) {
  const file = path.join(DIR, `${p.id}.webp`);
  if (!fs.existsSync(file)) {
    if (!src) continue;
    try {
      const res = await get(src);
      if (res.headers.get("content-type") !== "image/webp") throw new Error("non è un'immagine WebP");
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    } catch (e) {
      console.warn(`Foto ${p.id} saltata, riprovo al prossimo giro: ${e.message}`);
      continue;
    }
  }
  photos.push({ ...p, foto: `/assets/instagram/${p.id}.webp` });
}

fs.writeFileSync(DATA, JSON.stringify(photos, null, 2) + "\n");
const used = new Set(photos.map((p) => `${p.id}.webp`));
for (const f of fs.readdirSync(DIR)) if (f.endsWith(".webp") && !used.has(f)) fs.unlinkSync(path.join(DIR, f));
console.log(`Foto di Instagram sul sito: ${photos.length}`);
