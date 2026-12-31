---
layout: default
---

<div class="grid cols-2 home-top">
  <div class="home-main">
  <section class="card">
    <h1 class="h1">Chronodaddy</h1>
    <p class="subtitle">Recensioni, confronti e collezioni di orologi, provati su un polso da 16,5 cm.</p>

    <div class="kpi">
      <div class="k">
        <div class="n" id="kpi-subs">—</div>
        <div class="l">Iscritti</div>
      </div>
      <div class="k">
        <div class="n" id="kpi-views">—</div>
        <div class="l">Visualizzazioni totali</div>
      </div>
      <div class="k">
        <div class="n" id="kpi-videos">—</div>
        <div class="l">Video</div>
      </div>
    </div>

    <hr/>

    <p>
      <a class="btn" href="https://www.youtube.com/@{{ site.youtube_handle }}" target="_blank" rel="noopener">Vai al canale YouTube</a>
      &nbsp; <a class="btn" href="{{ '/media-kit/' | relative_url }}">Media kit</a>
    </p>
  </section>

  {% include banner-guida.html %}
  </div>

  <aside class="card">
    <img class="sidebar-logo" src="{{ site.logo_image | relative_url }}" alt="Chronodaddy">
    <h2 style="margin:0 0 6px;">Chi sono</h2>
    <p class="subtitle" style="margin-bottom:12px;">
    </p>
    Un papà appassionato di orologi. Ogni video del canale diventa qui un articolo, da leggere o da guardare.

    <hr/>
    <p style="margin:0;">
      <a class="btn" href="{{ '/contatti/' | relative_url }}">Contattami</a>
    </p>
  </aside>
</div>

<section class="band">
  <div class="band-head"><h2>Ultimi video</h2><a href="{{ '/video/' | relative_url }}">Tutti i video</a></div>
  <div class="video-grid">
    {% for post in site.posts limit: 6 %}{% include video-card.html post=post %}{% endfor %}
  </div>
</section>

{% assign articoli = site.blog | sort: "date" | reverse %}
{% if articoli.size > 0 %}
<section class="band">
  <div class="band-head"><h2>Dal blog</h2><a href="{{ '/blog/' | relative_url }}">Tutti gli articoli</a></div>
  <div class="video-grid">
    {% for post in articoli limit: 3 %}{% include blog-card.html post=post %}{% endfor %}
  </div>
</section>
{% endif %}

{% include instagram.html %}

<section class="band" data-carousel>
  <div class="band-head">
    <h2>Shorts</h2>
    <a href="{{ '/shorts/' | relative_url }}">Tutti gli Shorts</a>
    <span class="arrows">
      <button type="button" data-dir="-1" aria-label="Shorts precedenti">‹</button>
      <button type="button" data-dir="1" aria-label="Shorts successivi">›</button>
    </span>
  </div>
  <div class="carousel-track">
    {% for s in site.data.shorts limit: 15 %}{% include short-card.html short=s %}{% endfor %}
  </div>
</section>

{% include vetrina.html %}

<script>
(async function(){
  // KPI opzionali: se assets/channel-stats.json esiste, lo mostra.
  try{
    const res = await fetch("{{ '/assets/channel-stats.json' | relative_url }}", {cache:"no-store"});
    if(!res.ok) return;
    const s = await res.json();
    const fmt = (n)=> (typeof n==="number" ? n.toLocaleString("it-IT") : "—");
    document.getElementById("kpi-subs").textContent = fmt(s.subscribers);
    document.getElementById("kpi-views").textContent = fmt(s.views);
    document.getElementById("kpi-videos").textContent = fmt(s.videos);
  }catch(e){}
})();
</script>