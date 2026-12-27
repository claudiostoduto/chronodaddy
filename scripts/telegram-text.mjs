/**
 * Regole e testi degli annunci sul canale Telegram.
 * Stanno separati dall'invio per poterli provare con `npm test`.
 */
import { bestThumb, cleanDescription, cleanTitle, isoToSeconds } from "./youtube-text.mjs";

const HOUR = 3600e3;
/** Un video più vecchio di così non è più una novità: non si annuncia. */
export const MAX_AGE = 72 * HOUR;
/** Uno Short dura al massimo 3 minuti (più un piccolo margine). */
const SHORT_SECONDS = 185;
const SHORT_LIST_DELAY = 6 * HOUR;

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cut = (s, max) =>
  s.length <= max ? s : s.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[,;:.\s]+$/, "") + "…";

/**
 * "short", "video" oppure null se è presto per dirlo: YouTube può metterci un po'
 * a inserire uno Short nell'elenco degli Short, e non va annunciato come video completo.
 */
export function kindOf(video, shortIds, now) {
  if (shortIds.has(video.id)) return "short";
  if (isoToSeconds(video.contentDetails?.duration) > SHORT_SECONDS) return "video";
  return now - Date.parse(video.snippet.publishedAt) > SHORT_LIST_DELAY ? "video" : null;
}

/** I video da annunciare adesso, dal più vecchio al più nuovo. */
export function toAnnounce(videos, shortIds, state, now) {
  return videos
    .filter((v) => v.status.privacyStatus === "public" && v.snippet.liveBroadcastContent === "none")
    .filter((v) => {
      const published = Date.parse(v.snippet.publishedAt);
      return published > Date.parse(state.since) && now - published < MAX_AGE;
    })
    .filter((v) => !state.sent.includes(v.id))
    .map((video) => ({ video, kind: kindOf(video, shortIds, now) }))
    .filter((x) => x.kind)
    .sort((a, b) => a.video.snippet.publishedAt.localeCompare(b.video.snippet.publishedAt));
}

/**
 * Il messaggio da pubblicare (senza il canale). `photo` è la copertina del video completo:
 * viene annunciato appena esce, quando Telegram può non riuscire ancora a creare l'anteprima del link.
 */
export function message(video, kind) {
  const title = cleanTitle(video.snippet.title);
  // le righe con un link (per esempio Amazon) restano su YouTube
  const paragraphs = cleanDescription(video.snippet.description ?? "")
    .map((p) => p.filter((l) => !/https?:\/\//i.test(l)).join("\n"))
    .filter(Boolean);

  let url, parts;
  if (kind === "short") {
    url = `https://www.youtube.com/shorts/${video.id}`;
    const text = cut(paragraphs.join("\n\n"), 700);
    parts = [
      "⌚ <b>Orologio del Giorno</b>",
      escapeHtml(title),
      text !== title && escapeHtml(text),
      `<a href="${url}">Guarda lo Short</a>`,
    ];
  } else {
    url = `https://www.youtube.com/watch?v=${video.id}`;
    parts = [
      "🎬 <b>È uscito il nuovo video di Chronodaddy!</b>",
      `<b>${escapeHtml(title)}</b>`,
      escapeHtml(cut(paragraphs[0] ?? "", 400)),
      `▶️ <a href="${url}">Guardalo ora su YouTube</a>`,
      "Buona visione! Poi ditemi cosa ne pensate nei commenti al video.",
    ];
  }
  return {
    photo: kind === "video" ? bestThumb(video.snippet.thumbnails) : "",
    text: parts.filter(Boolean).join("\n\n"),
    parse_mode: "HTML",
    link_preview_options: { url, prefer_large_media: true },
  };
}

/** Giorno (0 = domenica) e minuti dalla mezzanotte in Italia, con ora legale e solare. */
export function romeClock(now) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Rome", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(now).map((x) => [x.type, x.value])
  );
  return { sunday: p.weekday === "Sun", minutes: +p.hour * 60 + +p.minute };
}

/**
 * Millisecondi di attesa prima del prossimo controllo, 0 = finito.
 * GitHub avvia i lavori programmati con ore di ritardo: la domenica quello partito
 * nel pomeriggio resta acceso fino all'uscita del video delle 19:30.
 * Dalle 14:00 alle 19:50 sono 5 ore e 50: GitHub ferma un lavoro dopo 6 ore.
 */
export function nextWait(now, videoSent) {
  const { sunday, minutes } = romeClock(now);
  const [from, release, end] = [14 * 60, 19 * 60 + 30, 19 * 60 + 50];
  if (!sunday || videoSent || minutes < from || minutes >= end) return 0;
  return minutes < release - 1 ? Math.min(10, release - 1 - minutes) * 60e3 : 60e3;
}
