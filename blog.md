---
layout: page
title: Blog
subtitle: Notizie, opinioni e guide sul mondo degli orologi.
excerpt: "Il blog di Chronodaddy: notizie, opinioni e guide sul mondo degli orologi, raccontate da un appassionato."
permalink: /blog/
---

{% assign articoli = site.blog | sort: "date" | reverse %}
{% if articoli.size > 0 %}
<div class="video-grid blog-elenco">
  {% for post in articoli %}{% include blog-card.html post=post %}{% endfor %}
</div>
{% else %}
<p class="blog-elenco">Il primo articolo arriva a breve. Intanto trovi recensioni e confronti nella pagina dei <a href="{{ '/video/' | relative_url }}">video</a>.</p>
{% endif %}
