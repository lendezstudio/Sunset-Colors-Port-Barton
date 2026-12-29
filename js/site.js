/* Page behaviour: links, menu, photo slider, tabs, map, gallery */
(() => {
  const S = window.SITE;
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Links from site-config.js */
  const wa = t => S.whatsappLink + S.whatsapp + (t ? "&text=" + encodeURIComponent(t) : "");
  $$("[data-wa]").forEach(a => a.href = wa(a.dataset.wa));
  $$("[data-link]").forEach(a => a.href = S[a.dataset.link]);
  $$("[data-mail]").forEach(a => a.href = "mailto:" + S.email);

  /* Header menus */
  const header = document.querySelector(".header"), btn = document.querySelector(".menu-btn");
  const drop = document.querySelector(".has-drop"), dropBtn = document.querySelector(".drop-btn");
  const setDrop = open => { drop.classList.toggle("open", open); dropBtn.setAttribute("aria-expanded", open); };
  dropBtn.addEventListener("click", () => setDrop(!drop.classList.contains("open")));
  document.addEventListener("click", e => { if (!drop.contains(e.target)) setDrop(false); });
  drop.addEventListener("focusout", e => { if (!drop.contains(e.relatedTarget)) setDrop(false); });
  const setMenu = open => {
    header.classList.toggle("open", open); btn.setAttribute("aria-expanded", open);
    btn.textContent = open ? "Close" : "Menu"; document.body.style.overflow = open ? "hidden" : "";
    $$("main, .footer, .dock").forEach(e => e.inert = open);
  };
  btn.addEventListener("click", () => setMenu(!header.classList.contains("open")));
  $$(".nav a").forEach(a => a.addEventListener("click", () => { setMenu(false); setDrop(false); }));
  addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (drop.classList.contains("open")) { setDrop(false); dropBtn.focus(); }
    if (header.classList.contains("open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width:1101px)").addEventListener("change", () => setMenu(false));

  /* Photo slider: other photos load after the first one */
  $$(".slider").forEach(box => {
    const slides = $$(".slide", box), dots = $$(".dots button:not(.hold)", box), hold = box.querySelector(".hold");
    let i = 0, held = calm, timer, x0 = null;
    const go = n => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle("on", k === i));
      dots.forEach((d, k) => k === i ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"));
    };
    const run = () => { clearInterval(timer); if (!held && !document.hidden) timer = setInterval(() => go(i + 1), 6000); };
    const show = () => { hold.classList.toggle("held", held); hold.setAttribute("aria-label", held ? "Play photos" : "Pause photos"); };
    dots.forEach((d, k) => d.addEventListener("click", () => { go(k); run(); }));
    hold.addEventListener("click", () => { held = !held; show(); run(); });
    document.addEventListener("visibilitychange", run);
    box.addEventListener("pointerdown", e => x0 = e.isPrimary ? e.clientX : null);
    box.addEventListener("pointerup", e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) { go(i + (e.clientX < x0 ? 1 : -1)); run(); } x0 = null; });
    box.addEventListener("pointercancel", () => x0 = null);
    box.addEventListener("dragstart", e => e.preventDefault());
    box.style.touchAction = "pan-y pinch-zoom";
    const start = () => { box.classList.add("ready"); box.querySelector(".dots").hidden = false; show(); run(); };
    document.readyState === "complete" ? start() : addEventListener("load", start);
  });

  /* Tabs: without JavaScript every part is simply listed */
  $$(".tabs").forEach(box => {
    const panels = $$(".tab", box), list = document.createElement("div");
    list.className = "tablist"; list.setAttribute("role", "tablist"); list.setAttribute("aria-label", "Before you book");
    const tabs = panels.map(p => {
      const b = document.createElement("button"); b.type = "button"; b.id = p.id + "-t"; b.textContent = p.querySelector("h3").textContent;
      b.setAttribute("role", "tab"); b.setAttribute("aria-controls", p.id); p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", b.id); list.append(b); return b;
    });
    const pick = n => { panels.forEach((p, k) => p.hidden = k !== n); tabs.forEach((b, k) => { b.setAttribute("aria-selected", k === n); b.tabIndex = k === n ? 0 : -1; }); };
    tabs.forEach((b, k) => b.addEventListener("click", () => pick(k)));
    list.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = (tabs.indexOf(document.activeElement) + d + tabs.length) % tabs.length; pick(n); tabs[n].focus(); });
    box.prepend(list); box.classList.add("ready"); pick(0);
  });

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
