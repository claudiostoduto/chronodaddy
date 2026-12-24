---
title: Video
subtitle: Recensioni, confronti e collezioni.
excerpt: "Tutti i video di Chronodaddy: recensioni, confronti e collezioni di orologi, con testo e scheda per ogni video."
permalink: /video/
redirect_from:
  - /portfolio/
---

<label class="meta" for="tagFilter">Cerca una marca o un modello</label>
<input class="input" id="tagFilter" type="search" placeholder="es. Seiko, Tudor, NY0040">
<p class="meta" id="noResults" hidden>Nessun video trovato. Prova con un altro nome.</p>

<div class="video-grid" id="postList">
  {% for post in site.posts %}{% include video-card.html post=post %}{% endfor %}
</div>

<script>
(function(){
  const input = document.getElementById("tagFilter");
  const items = Array.from(document.querySelectorAll("#postList [data-search]"));
  const none = document.getElementById("noResults");
  input.value = new URLSearchParams(location.search).get("tag") || "";
  function apply(){
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    items.forEach(a => {
      const ok = words.every(w => a.dataset.search.includes(w));
      a.hidden = !ok;
      if(ok) shown++;
    });
    none.hidden = shown > 0;
  }
  input.addEventListener("input", apply);
  apply();
})();
</script>
