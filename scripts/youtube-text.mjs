/**
 * Funzioni pure che trasformano i dati di YouTube nei file del sito.
 * Stanno separate dalla sincronizzazione per poterle provare con `npm test`.
 */

// Righe standard delle descrizioni (contatti, social, inviti): non servono nell'articolo.
const BOILERPLATE = [
  /scrivimi nei commenti cosa ne pensi/i,
  /iscriviti al canale/i,
  /per collaborazioni/i,
  /box utilizzat[io]/i,
  /cerchio del tempo/i,
  /simone sperandeo/i,
  /amazon prime/i,
  /sostenere il canale/i,
  /^\W*sito web\b/iu,
  /^\W*(canale|chat|gruppo) telegram\b/iu,
  /^\W*instagram\b/iu,
  /https?:\/\/(www\.)?(t\.me|instagram\.com|chat\.whatsapp\.com|chronodaddy\.it|mrclaus\.xyz)\S*\s*$/i,
];

const HASHTAG = /#[\p{L}\p{N}_]+/gu;

export const isAmazon = (url) => /^https?:\/\/(amzn\.to|link\.amazon|(www\.)?amazon\.)/i.test(url);

export function slugify(s) {
  return s
    .replace(HASHTAG, " ")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/['’]/g, "-")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 80)
    .replace(/-$/, "");
}

/** Titolo leggibile: senza hashtag, a meno che il titolo sia fatto solo di hashtag. */
export function cleanTitle(title) {
  const t = title.replace(HASHTAG, " ").replace(/\s+/g, " ").replace(/\s+([.,!?])/g, "$1").trim();
  return t || title.trim();
}

/** Toglie righe standard e righe di soli hashtag; restituisce i paragrafi (array di righe). */
export function cleanDescription(description) {
  const lines = description
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => !BOILERPLATE.some((re) => re.test(l)))
    .filter((l) => !(l.includes("#") && l.replace(HASHTAG, "").replace(/[\s,.|]/g, "") === ""));
  const paragraphs = [[]];
  for (const l of lines) {
    if (l) paragraphs.at(-1).push(l);
    else if (paragraphs.at(-1).length) paragraphs.push([]);
  }
  return paragraphs.filter((p) => p.length);
}

const escapeHtml = (s) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // Jekyll interpreterebbe {{ }} e {% %} come codice
    .replace(/\{/g, "&#123;")
    .replace(/\}/g, "&#125;");

function inline(text) {
  return text
    .split(/(https?:\/\/[^\s<>"]+)/g)
    .map((part, i) => {
      if (i % 2 === 0) return escapeHtml(part);
      const trail = part.match(/[).,;:!?]+$/)?.[0] ?? "";
      const url = part.slice(0, part.length - trail.length);
      const rel = isAmazon(url) ? "sponsored nofollow noopener" : "noopener";
      return `<a href="${escapeHtml(url)}" target="_blank" rel="${rel}">${escapeHtml(url)}</a>${escapeHtml(trail)}`;
    })
    .join("");
}

const BULLET = /^[*•\-–]\s+/;

export function toHtml(paragraphs) {
  const out = [];
  for (const p of paragraphs) {
    let text = [];
    let items = [];
    const flushText = () => text.length && out.push(`<p>${text.join("<br>\n")}</p>`) && (text = []);
    const flushItems = () =>
      items.length && out.push(`<ul>\n${items.map((i) => `<li>${i}</li>`).join("\n")}\n</ul>`) && (items = []);
    for (const line of p) {
      if (BULLET.test(line)) {
        flushText();
        items.push(inline(line.replace(BULLET, "")));
      } else {
        flushItems();
        text.push(inline(line));
      }
    }
    flushText();
    flushItems();
  }
  return out.join("\n\n");
}

export function makeExcerpt(paragraphs, fallback, max = 155) {
  const text = paragraphs.flat().join(" ").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();
  if (!text) return fallback;
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[,;:.\s]+$/, "") + "…";
}

/** Unisce i tag senza doppioni (maiuscole ignorate). "youtube" non dice nulla: via. */
export function mergeTags(...lists) {
  const seen = new Map();
  for (const raw of lists.flat()) {
    const tag = String(raw ?? "").replace(/^#/, "").replace(/\s+/g, " ").trim();
    const key = tag.toLowerCase();
    if (tag && key !== "youtube" && !seen.has(key)) seen.set(key, tag);
  }
  return [...seen.values()];
}

export function hashtags(text) {
  return (text.match(HASHTAG) ?? []).map((h) => h.slice(1));
}

export function isoToSeconds(iso = "") {
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return 0;
  const [, d = 0, h = 0, min = 0, s = 0] = m;
  return +d * 86400 + +h * 3600 + +min * 60 + +s;
}

export const bestThumb = (t = {}) => (t.maxres ?? t.standard ?? t.high ?? t.medium ?? t.default)?.url ?? "";

/** Data del giorno in Italia: un video uscito alle 23:30 UTC è del giorno dopo. */
export const romeDate = (iso) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date(iso));

// Una stringa JSON è anche una stringa YAML valida: virgolette ed emoji non rompono più il post.
export function frontMatter(fields) {
  const body = Object.entries(fields)
    .map(([k, v]) => `${k}: ${k === "date" || k === "last_modified_at" ? v : JSON.stringify(v)}`)
    .join("\n");
  return `---\n${body}\n---\n`;
}

/** Testo in Markdown scritto a mano: il primo paragrafo fa anche da riassunto per Google. */
export function readExtra(markdown = "") {
  const body = markdown.replace(/\r/g, "").trim().replace(/\{/g, "&#123;").replace(/\}/g, "&#125;");
  const intro = body.split(/\n\s*\n/)[0].replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`#]/g, "");
  return { body, intro };
}

/** Il file completo di un video. `extra` è il testo di _testi/<videoId>.md, se c'è. */
export function renderPost(video, { date, extra = "", modified = "" }) {
  const s = video.snippet;
  const paragraphs = cleanDescription(s.description ?? "");
  const { body, intro } = readExtra(extra);
  const html = [toHtml(paragraphs), body].filter(Boolean).join("\n\n");
  const title = cleanTitle(s.title);
  return (
    frontMatter({
      title,
      date,
      ...(modified && { last_modified_at: modified }),
      auto: true,
      videoId: video.id,
      youtubeUrl: `https://www.youtube.com/watch?v=${video.id}`,
      publishedAt: s.publishedAt,
      duration: video.contentDetails?.duration ?? "",
      thumbnail: bestThumb(s.thumbnails),
      tags: mergeTags(s.tags ?? [], hashtags(`${s.title} ${s.description ?? ""}`)).slice(0, 15),
      affiliate: /href="https?:\/\/(amzn\.to|link\.amazon|(www\.)?amazon\.)/i.test(html),
      excerpt: makeExcerpt(intro ? [[intro]] : paragraphs, title),
    }) + `\n${html}\n`
  );
}

// Tag, foto e durata non cambiano quello che si legge nell'articolo.
const readable = (text) => text.replace(/^(last_modified_at|tags|thumbnail|duration): .*\n/gm, "");

/**
 * Come renderPost, ma tiene la data di modifica che finisce nella sitemap:
 * passa a `today` solo se è cambiato il testo o il titolo, altrimenti resta quella di prima.
 */
export function updatePost(video, { date, extra = "", old = "", today }) {
  const before = old.match(/^last_modified_at: (.+)$/m)?.[1] ?? "";
  const same = renderPost(video, { date, extra, modified: before });
  if (!old || readable(same) === readable(old)) return same;
  return renderPost(video, { date, extra, modified: today });
}
