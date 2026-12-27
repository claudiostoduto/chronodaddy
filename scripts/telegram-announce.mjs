/**
 * Annuncia sul canale Telegram i nuovi video e Short di YouTube.
 *
 *  - al primo avvio segna solo la data di partenza: quello che è già uscito non viene annunciato
 *  - ogni video viene registrato in _data/telegram.json e salvato su GitHub PRIMA dell'invio,
 *    così non parte mai due volte; se Telegram lo rifiuta, si toglie e si riprova al giro dopo
 *
 * `--check` controlla bot e canale senza scrivere nulla sul canale.
 * Richiede i secret TELEGRAM_BOT_TOKEN, YT_API_KEY e YT_CHANNEL_ID.
 */
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { message, nextWait, toAnnounce } from "./telegram-text.mjs";

const {
  TELEGRAM_BOT_TOKEN: token,
  TELEGRAM_CHAT: chat = "@chronodaddy",
  YT_API_KEY: apiKey,
  YT_CHANNEL_ID: channelId,
} = process.env;
const STATE = "_data/telegram.json";
const check = process.argv.includes("--check");

if (!token) {
  console.log("Telegram non è ancora collegato: manca il secret TELEGRAM_BOT_TOKEN.");
  process.exit(check ? 1 : 0);
}

/** L'indirizzo contiene il token: non va mai scritto nei log. */
async function telegram(method, body) {
  let res;
  try {
    res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30e3),
    });
  } catch {
    throw new Error(`Telegram ${method}: nessuna risposta`);
  }
  const json = await res.json().catch(() => null);
  if (json?.ok) return json.result;
  const err = new Error(`Telegram ${method}: ${res.status} ${json?.description ?? ""}`);
  err.refused = json?.ok === false && res.status < 500; // risposta chiara: il messaggio non è partito
  throw err;
}

/** Pubblica con la copertina; se Telegram la rifiuta, il messaggio parte comunque con il solo testo. */
async function publish({ photo, ...msg }) {
  if (photo) {
    try {
      const { text: caption, parse_mode } = msg;
      return await telegram("sendPhoto", { chat_id: chat, photo, caption, parse_mode });
    } catch (err) {
      if (!err.refused) throw err; // forse è partito: non va mandato due volte
      console.error(`⚠️ ${err.message}: pubblico senza copertina.`);
    }
  }
  return telegram("sendMessage", { chat_id: chat, ...msg });
}

async function youtube(resource, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  for (const [k, v] of Object.entries({ ...params, key: apiKey })) url.searchParams.set(k, v);
  const res = await fetch(url, { signal: AbortSignal.timeout(30e3) });
  if (!res.ok) throw new Error(`YouTube ${resource}: ${res.status}`);
  return (await res.json()).items;
}

const latestIds = async (list) =>
  (await youtube("playlistItems", { part: "contentDetails", maxResults: 50, playlistId: list + channelId.slice(2) }))
    .map((i) => i.contentDetails.videoId);

const git = (...args) => execFileSync("git", args, { stdio: ["ignore", "ignore", "inherit"] });

async function save(state, text) {
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2) + "\n");
  git("add", STATE);
  git("commit", "-m", text);
  for (let attempt = 1; ; attempt++) {
    try {
      git("pull", "--rebase");
      git("push");
      return;
    } catch (err) {
      if (attempt === 4) throw err;
      await sleep(attempt * 5e3);
    }
  }
}

if (check) {
  const bot = await telegram("getMe");
  const member = await telegram("getChatMember", { chat_id: chat, user_id: bot.id });
  if (member.status !== "administrator" || !member.can_post_messages) {
    console.error(`❌ @${bot.username} non può pubblicare su ${chat}: rendilo amministratore del canale.`);
    process.exit(1);
  }
  console.log(`✅ @${bot.username} può pubblicare su ${chat}. Nessun messaggio inviato.`);
  process.exit(0);
}

if (!apiKey || !channelId) throw new Error("Mancano YT_API_KEY o YT_CHANNEL_ID.");

if (!fs.existsSync(STATE)) {
  await save({ since: new Date().toISOString(), sent: [] }, "chore: start Telegram announcements");
  console.log("Prima partenza: da adesso annuncio solo i video nuovi.");
}
const state = JSON.parse(fs.readFileSync(STATE, "utf8"));

/** Restituisce true se ha annunciato un video completo. */
async function announceNew() {
  const [uploads, shorts] = await Promise.all([latestIds("UU"), latestIds("UUSH")]);
  const videos = await youtube("videos", { part: "snippet,contentDetails,status", id: uploads.join(","), maxResults: 50 });
  let videoSent = false;
  for (const { video, kind } of toAnnounce(videos, new Set(shorts), state, Date.now())) {
    state.sent.push(video.id);
    await save(state, `chore: announce ${video.id} on Telegram`);
    try {
      const post = await publish(message(video, kind));
      console.log(`✅ Annunciato ${kind}: ${video.id} (messaggio ${post.message_id})`);
    } catch (err) {
      if (err.refused) {
        state.sent = state.sent.filter((id) => id !== video.id);
        await save(state, `chore: retry ${video.id} on Telegram`);
      }
      throw err;
    }
    videoSent ||= kind === "video";
  }
  return videoSent;
}

let videoSent = false;
for (;;) {
  try {
    videoSent = (await announceNew()) || videoSent;
  } catch (err) {
    // Durante l'attesa della domenica un errore passeggero non deve far perdere il video.
    if (!nextWait(Date.now(), videoSent)) throw err;
    console.error(`⚠️ ${err.message}: riprovo.`);
  }
  const wait = nextWait(Date.now(), videoSent);
  if (!wait) break;
  await sleep(wait);
}
