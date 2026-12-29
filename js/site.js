/* Page behaviour: links, menu, colour shift, video, map, gallery */
(() => {
  const S = window.SITE, root = document.documentElement;
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm) root.classList.add("motion");

  /* Links from site-config.js */
  const wa = t => S.whatsappLink + S.whatsapp + (t ? "&text=" + encodeURIComponent(t) : "");
  $$("[data-wa]").forEach(a => a.href = wa(a.dataset.wa));
  $$("[data-link]").forEach(a => a.href = S[a.dataset.link]);
  $$("[data-mail]").forEach(a => a.href = "mailto:" + S.email);

  /* Header and phone menu */
  const header = document.querySelector(".header"), btn = document.querySelector(".menu-btn");
  const hero = document.querySelector("[data-hero]");
  const overMedia = [hero, document.querySelector(".sky")].filter(Boolean);
  const onScroll = () => header.classList.toggle("over", overMedia.some(e => { const r = e.getBoundingClientRect(); return r.top < 10 && r.bottom > (e === hero ? 90 : innerHeight * .9); }));
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const setMenu = open => {
    header.classList.toggle("open", open); btn.setAttribute("aria-expanded", open);
    btn.textContent = open ? "Close" : "Menu"; document.body.style.overflow = open ? "hidden" : "";
    $$("main, .footer, .dock").forEach(e => e.inert = open);
  };
  btn.addEventListener("click", () => setMenu(!header.classList.contains("open")));
  addEventListener("keydown", e => { if (e.key === "Escape" && header.classList.contains("open")) { setMenu(false); btn.focus(); } });
  matchMedia("(min-width:1024px)").addEventListener("change", () => setMenu(false));

  /* The day moves on: page colour follows the section in the middle of the screen */
  const toned = $$("main [data-tone]");
  const setTone = () => {
    let now = toned[0]; for (const s of toned) if (s.getBoundingClientRect().top <= innerHeight * .5) now = s;
    if (now && !now.classList.contains("live")) document.body.dataset.tone = now.dataset.tone;
  };
  let toneQueued = false;
  addEventListener("scroll", () => { if (!toneQueued) { toneQueued = true; requestAnimationFrame(() => { toneQueued = false; setTone(); }); } }, { passive: true });
  setTone();

  /* Reveals */
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$(".rv").forEach(e => rv.observe(e));

  /* Video: poster first, one file for phones and one for wide screens */
  const net = navigator.connection || {}, slow = net.saveData || /(^|-)[23]g$/.test(net.effectiveType || "");
  $$("video[data-src]").forEach(v => {
    const b = v.closest("section").querySelector(".vid-btn");
    let wanted = !(calm || slow), visible = false;
    const show = () => { b.classList.toggle("paused", !wanted); b.setAttribute("aria-label", wanted ? "Pause background video" : "Play background video"); };
    const run = () => {
      if (wanted && visible) {
        if (!v.src) v.src = matchMedia("(max-width:767px) and (orientation:portrait)").matches ? v.dataset.srcPhone : v.dataset.src;
        v.play().catch(() => { if (visible && v.paused) { wanted = false; show(); } });
      } else v.pause();
    };
    v.muted = true;
    v.addEventListener("playing", () => v.classList.add("on"));
    v.addEventListener("error", () => { v.classList.remove("on"); b.hidden = true; });
    b.addEventListener("click", () => { wanted = !wanted; show(); run(); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }, { threshold: .08 }).observe(v);
    show();
  });

  /* Pinned sky: day, golden hour, last light, dark */
  const sky = document.querySelector(".sky");
  if (sky && !calm) {
    sky.classList.add("live");
    const layers = [...$$("picture", sky), sky.querySelector(".night")], lines = $$(".sky-lines p", sky);
    const fade = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
    let queued = false;
    const draw = () => {
      queued = false;
      const r = sky.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
      if (r.top <= innerHeight * .5 && r.bottom > innerHeight * .5) document.body.dataset.tone = p < .55 ? "gold" : "dusk";
      layers[1].style.opacity = fade(p, .18, .42); layers[2].style.opacity = fade(p, .45, .68); layers[3].style.opacity = fade(p, .78, 1) * .8;
      lines[0].style.opacity = 1 - fade(p, .18, .28);
      lines[1].style.opacity = Math.min(fade(p, .33, .42), 1 - fade(p, .54, .62));
      lines[2].style.opacity = fade(p, .68, .8);
    };
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
    addEventListener("resize", draw); draw();
  }

  /* Google Map: loads near the screen; the cover keeps it from trapping scroll */
  $$(".mapbox").forEach(box => {
    const cover = document.createElement("button");
    cover.type = "button"; cover.className = "map-cover"; cover.innerHTML = "<span>Tap to move the map</span>";
    new IntersectionObserver((es, io) => {
      if (!es[0].isIntersecting) return; io.disconnect();
      const f = document.createElement("iframe");
      f.title = "Google Map showing Sunset Colors at Nao-Nao Beach, Port Barton"; f.src = S.mapEmbed; f.referrerPolicy = "no-referrer-when-downgrade"; f.allowFullscreen = true;
      f.tabIndex = -1; box.replaceChildren(f, cover);
      cover.addEventListener("click", () => { cover.hidden = true; f.tabIndex = 0; f.focus(); });
    }, { rootMargin: "400px" }).observe(box);
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && cover.isConnected) { cover.hidden = false; box.querySelector("iframe").tabIndex = -1; } }).observe(box);
  });

  /* Gallery viewer: photos, or clips when a link has data-video */
  const items = $$(".gal a");
  if (items.length && window.HTMLDialogElement) {
    const d = document.createElement("dialog"); d.className = "lb"; d.setAttribute("aria-label", "Photo viewer");
    d.innerHTML = '<div class="lb-top"><span class="lb-n" aria-live="polite"></span><button type="button" data-a="x">Close</button></div><div class="lb-stage"></div><div class="lb-end"><button type="button" data-a="p">Previous</button><p></p><button type="button" data-a="n">Next</button></div>';
    document.body.append(d);
    const stage = d.querySelector(".lb-stage"); let i = 0, x0 = null, y0 = 0;
    const go = n => {
      i = (n + items.length) % items.length; const a = items[i], alt = a.querySelector("img").alt; let m;
      if (a.dataset.video) { m = document.createElement("video"); Object.assign(m, { src: a.dataset.video, controls: true, muted: true, loop: true, playsInline: true, autoplay: !calm }); }
      else { m = new Image(); m.src = a.href; m.alt = alt; m.draggable = false; }
      stage.replaceChildren(m); d.querySelector("p").textContent = alt; d.querySelector(".lb-n").textContent = `${i + 1} of ${items.length}`;
      if (!items[(i + 1) % items.length].dataset.video) new Image().src = items[(i + 1) % items.length].href;
    };
    items.forEach((a, n) => a.addEventListener("click", e => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); go(n); d.showModal(); document.body.style.overflow = "hidden"; }));
    d.addEventListener("click", e => { const a = e.target.dataset && e.target.dataset.a; if (a === "x") d.close(); if (a === "p") go(i - 1); if (a === "n") go(i + 1); });
    d.addEventListener("keydown", e => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); });
    d.addEventListener("close", () => { stage.replaceChildren(); document.body.style.overflow = ""; items[i].focus(); });
    stage.addEventListener("pointerdown", e => { x0 = e.isPrimary ? e.clientX : null; y0 = e.clientY; });
    stage.addEventListener("pointercancel", () => x0 = null);
    stage.addEventListener("pointerup", e => { if (x0 === null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - y0)) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
  }
})();
