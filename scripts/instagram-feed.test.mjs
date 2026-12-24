import test from "node:test";
import assert from "node:assert/strict";
import { imageExt, mergePhotos, photosFromFeed, MAX_FOTO } from "./instagram-feed.mjs";

const sizes = { medium: { mediaUrl: "https://cdn.example/a.webp" } };
const post = (id, day, extra = {}) => ({
  id, mediaType: "IMAGE", sizes, caption: "pagato 500 €",
  timestamp: new Date(Date.UTC(2026, 11, day)).toISOString(),
  permalink: `https://www.instagram.com/p/${id}/`, ...extra,
});
const saved = (id, day) => ({ id, data: post(id, day).timestamp, link: "x", foto: "y" });
const ids = (l) => l.map((p) => p.id);

test("solo foto: niente Reel, e degli album la prima foto", () => {
  const album = post("b", 2, {
    mediaType: "CAROUSEL_ALBUM", sizes: undefined,
    children: [{ mediaType: "VIDEO", sizes }, { mediaType: "IMAGE", sizes: { medium: { mediaUrl: "https://cdn.example/2.webp" } } }],
  });
  const out = photosFromFeed({ posts: [post("a", 3), album, post("c", 1, { mediaType: "VIDEO", isReel: true })] });
  assert.deepEqual(ids(out), ["a", "b"]);
  assert.equal(out[1].src, "https://cdn.example/2.webp");
});

test("le didascalie non arrivano sul sito", () => {
  assert.ok(!JSON.stringify(photosFromFeed({ posts: [post("a", 1)] })).includes("500"));
});

test("le foto uscite dal feed restano, quelle cancellate spariscono", () => {
  const out = mergePhotos([saved("cancellata", 8), saved("vecchia", 1)], { posts: [post("nuova", 9), post("altra", 5)] });
  assert.deepEqual(ids(out), ["nuova", "altra", "vecchia"]);
});

test("un feed di soli Reel non svuota il carosello, e il massimo è rispettato", () => {
  const old = Array.from({ length: 14 }, (_, i) => saved(`s${i}`, 14 - i));
  const out = mergePhotos(old, { posts: [post("r", 20, { mediaType: "VIDEO" })] });
  assert.equal(out.length, MAX_FOTO);
  assert.equal(out[0].id, "s0");
});

test("il formato viene dai byte, e ciò che non è un'immagine è scartato", () => {
  assert.equal(imageExt(Buffer.from("RIFF0000WEBPVP8 ")), "webp");
  assert.equal(imageExt(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "jpg");
  assert.equal(imageExt(Buffer.from("<html></html>")), null);
});
