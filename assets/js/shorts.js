// Gli Shorts si aprono nella pagina; senza JavaScript il link porta a YouTube.
document.addEventListener("click", (e) => {
  const card = e.target.closest("[data-short]");
  if (!card || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const thumb = card.querySelector(".short-thumb");
  if (thumb.querySelector("iframe")) return;
  e.preventDefault();
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${card.dataset.short}?autoplay=1&playsinline=1`;
  frame.title = card.querySelector(".short-title").textContent;
  frame.allow = "autoplay; encrypted-media; picture-in-picture";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allowFullscreen = true;
  thumb.replaceChildren(frame);
});

document.querySelectorAll("[data-carousel]").forEach((box) => {
  const track = box.querySelector(".carousel-track");
  box.querySelectorAll("[data-dir]").forEach((b) =>
    b.addEventListener("click", () =>
      track.scrollBy({ left: Number(b.dataset.dir) * track.clientWidth * 0.8, behavior: "smooth" })
    )
  );
});
