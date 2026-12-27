import test from "node:test";
import assert from "node:assert/strict";
import * as y from "./youtube-text.mjs";

const video = (snippet) => ({
  id: "abc123DEF45",
  snippet: { publishedAt: "2026-12-20T11:00:00Z", thumbnails: { high: { url: "h" }, maxres: { url: "m" } }, ...snippet },
  contentDetails: { duration: "PT10M42S" },
});

test("titolo con virgolette: front matter valido", () => {
  const out = y.renderPost(video({ title: 'Il "re" dei mari! #Seiko"', description: "" }), { date: "2026-08-20" });
  assert.match(out, /^title: "Il \\"re\\" dei mari! \\""$/m);
});

test("slug: accenti tenuti, hashtag tolti", () => {
  assert.equal(y.slugify("Perché ho comprato quel Rolex? #watch"), "perche-ho-comprato-quel-rolex");
  assert.equal(y.slugify("L’avevo venduto"), "l-avevo-venduto");
});

test("descrizione: restano i paragrafi, spariscono contatti e hashtag", () => {
  const d = "Primo paragrafo.\n\n* Panerai: bello\n* IWC: sobrio\n\n#Panerai #IWC\n\n👇 Scrivimi nei commenti cosa ne pensi!\n🔔 Iscriviti al canale per altri consigli\n📩 Per collaborazioni: a@b.it\n⌚I box utilizzati:  https://amzn.to/x\n👇🏻 Sito web: https://chronodaddy.it\n🗯️ Canale Telegram: https://t.me/chronodaddy\n📷 Instagram:  https://www.instagram.com/chronodaddy";
  assert.deepEqual(y.cleanDescription(d), [["Primo paragrafo."], ["* Panerai: bello", "* IWC: sobrio"]]);
  assert.equal(y.toHtml(y.cleanDescription(d)), "<p>Primo paragrafo.</p>\n\n<ul>\n<li>Panerai: bello</li>\n<li>IWC: sobrio</li>\n</ul>");
});

test("html e codice Jekyll nella descrizione sono neutralizzati", () => {
  const h = y.toHtml([["<script>x</script> {{ site }} {% raw %}"]]);
  assert.ok(!/<script|\{\{|\{%/.test(h));
});

test("link Amazon marcati come sponsorizzati", () => {
  const out = y.renderPost(video({ title: "Cinturini", description: "Nero: https://link.amazon/abc." }), { date: "2026-10-18" });
  assert.match(out, /href="https:\/\/link\.amazon\/abc" target="_blank" rel="sponsored/);
  assert.match(out, /^affiliate: true$/m);
});

test("tag: uniti senza doppioni e senza 'youtube'", () => {
  assert.deepEqual(y.mergeTags(["youtube", "HTD"], ["htd", "Seiko 5"], ["Seiko"]), ["HTD", "Seiko 5", "Seiko"]);
});

test("estratto breve e senza parole tagliate", () => {
  const e = y.makeExcerpt([["parola ".repeat(60)]], "t");
  assert.ok(e.length <= 155 && e.endsWith("parola…"));
});

test("data italiana", () => {
  assert.equal(y.romeDate("2026-07-01T22:30:00Z"), "2026-07-02");
});

test("testo scritto a mano: resta sotto la descrizione e diventa il riassunto", () => {
  const out = y.renderPost(video({ title: "Panerai", description: "Descrizione." }), {
    date: "2026-01-01",
    extra: "Intro con [link](/video/) e **grassetto**.\n\n## Misure\n\n{{ site }}\n",
  });
  assert.match(out, /^excerpt: "Intro con link e grassetto\."$/m);
  assert.match(out, /<p>Descrizione\.<\/p>\n\nIntro con \[link\]\(\/video\/\)[^]*\n\n## Misure\n/);
  assert.ok(!out.includes("{{"));
});

test("data di modifica: cambia solo quando cambia il testo", () => {
  const v = video({ title: "Prova", description: "Testo.", tags: ["Seiko"] });
  const first = y.updatePost(v, { date: "2026-01-01", today: "2026-02-01" });
  assert.doesNotMatch(first, /last_modified_at/);

  const edited = y.updatePost(v, { date: "2026-01-01", extra: "Nuovo.", old: first, today: "2026-02-01" });
  assert.match(edited, /^last_modified_at: 2026-02-01$/m);

  const later = { date: "2026-01-01", extra: "Nuovo.", old: edited, today: "2026-03-01" };
  assert.equal(y.updatePost(v, later), edited);

  const retagged = video({ title: "Prova", description: "Testo.", tags: ["Seiko", "Diver"] });
  assert.match(y.updatePost(retagged, later), /^last_modified_at: 2026-02-01$/m);
});
