import test from "node:test";
import assert from "node:assert/strict";
import * as t from "./telegram-text.mjs";

const now = Date.parse("2026-12-27T18:31:00Z");
const video = (id, o = {}) => ({
  id,
  status: { privacyStatus: o.privacy ?? "public" },
  snippet: { title: o.title ?? id, description: o.description ?? "", publishedAt: o.at ?? "2026-12-27T18:30:29Z", liveBroadcastContent: "none" },
  contentDetails: { duration: o.duration ?? "PT10M42S" },
});
const state = { since: "2026-12-26T00:00:00Z", sent: ["gia"] };

test("annuncia solo i nuovi, dal più vecchio, mai due volte", () => {
  const list = [
    video("nuovo"),
    video("short", { duration: "PT40S", at: "2026-12-27T08:00:00Z" }),
    video("gia"),
    video("vecchio", { at: "2026-12-20T18:30:00Z" }),
    video("privato", { privacy: "private" }),
  ];
  assert.deepEqual(
    t.toAnnounce(list, new Set(["short"]), state, now).map((x) => [x.video.id, x.kind]),
    [["short", "short"], ["nuovo", "video"]]
  );
});

test("uno Short non ancora in elenco aspetta, non diventa un video completo", () => {
  const v = video("s", { duration: "PT50S" });
  assert.equal(t.kindOf(v, new Set(), now), null);
  assert.equal(t.kindOf(v, new Set(["s"]), now), "short");
  assert.equal(t.kindOf(v, new Set(), now + 7 * 3600e3), "video");
});

test("i due messaggi sono diversi e il testo è protetto", () => {
  const v = video("abc", { title: "Seiko <5> & co. #watch", description: "Uno.\n\nDue.\nCinturino: https://amzn.to/x" });
  const s = t.message(v, "short");
  assert.equal(s.text, '⌚ <b>Orologio del Giorno</b>\n\nSeiko &lt;5&gt; &amp; co.\n\nUno.\n\nDue.\n\n<a href="https://www.youtube.com/shorts/abc">Guarda lo Short</a>');
  const l = t.message(v, "video");
  assert.ok(l.text.startsWith("🎬") && l.text.includes("watch?v=abc") && !l.text.includes("Due."));
  assert.equal(s.photo, "");
});

test("il video completo ha la copertina e sta nel limite di Telegram per le foto", () => {
  const v = video("abc", { title: "T".repeat(100), description: "parola ".repeat(500) });
  v.snippet.thumbnails = { high: { url: "h" }, maxres: { url: "m" } };
  const l = t.message(v, "video");
  assert.equal(l.photo, "m");
  assert.ok(l.text.replace(/<[^>]+>/g, "").length <= 1024);
});

test("la domenica aspetta le 19:30 italiane, d'inverno e d'estate", () => {
  const wait = (iso, sent = false) => t.nextWait(Date.parse(iso), sent) / 60e3;
  assert.equal(wait("2026-12-27T13:18:00Z"), 10);
  assert.equal(wait("2026-12-27T18:25:00Z"), 4);
  assert.equal(wait("2026-12-27T18:30:00Z"), 1);
  assert.equal(wait("2026-07-05T17:30:00Z"), 1);
  assert.equal(wait("2026-12-27T18:32:00Z", true), 0);
  assert.equal(wait("2026-12-27T19:15:00Z"), 0);
  assert.equal(wait("2026-12-27T09:00:00Z"), 0);
  assert.equal(wait("2026-12-28T18:00:00Z"), 0);
});
