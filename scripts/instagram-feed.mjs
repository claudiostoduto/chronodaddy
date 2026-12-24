// Regole per le foto di Instagram, separate dalla rete per poterle provare con «npm test».

export const MAX_FOTO = 12;

// Dal feed tiene solo le foto: i Reel sono già sul sito come Shorts.
// Di un post con più immagini usa la prima foto. Le didascalie restano fuori di proposito.
export function photosFromFeed(feed) {
  const out = [];
  for (const p of feed.posts ?? []) {
    const media =
      p.mediaType === "IMAGE" ? p
      : p.mediaType === "CAROUSEL_ALBUM" ? p.children?.find((c) => c.mediaType === "IMAGE")
      : null;
    const size = media?.sizes?.medium;
    if (!size?.mediaUrl?.startsWith("https://")) continue;
    if (!/^[\w-]+$/.test(p.id) || !p.permalink?.startsWith("https://www.instagram.com/")) continue;
    out.push({ id: p.id, link: p.permalink, data: p.timestamp, src: size.mediaUrl });
  }
  return out;
}

// Il feed mostra solo gli ultimi post: le foto uscite dal feed restano, fino a MAX_FOTO.
// Una foto salvata più recente del post più vecchio del feed, ma assente dal feed, è stata cancellata su Instagram.
export function mergePhotos(saved, feed) {
  const time = (x) => Date.parse(x);
  const fresh = photosFromFeed(feed);
  const inFeed = new Set(feed.posts.map((p) => p.id));
  const oldest = Math.min(...feed.posts.map((p) => time(p.timestamp)));
  const kept = saved.filter((s) => !inFeed.has(s.id) && time(s.data) < oldest);
  return [...fresh, ...kept].sort((a, b) => time(b.data) - time(a.data)).slice(0, MAX_FOTO);
}

// Il formato si legge dai primi byte del file: il tipo dichiarato dal server non è affidabile.
export function imageExt(bytes) {
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpg";
  if (bytes.toString("latin1", 1, 4) === "PNG") return "png";
  return null;
}
