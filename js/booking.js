/* ==========================================================
   DIRECT BOOKING REQUEST
   Reads the form, checks it, shows a summary, then opens
   WhatsApp or email with the message written. Nothing is sent
   or stored by this website.

   To grow later, fill in the two hooks below:
   - checkAvailability(request): connect a live calendar
   - afterReview(request): add an online deposit step
   ========================================================== */
window.Booking = (() => {
  const S = window.SITE;
  const hooks = { checkAvailability: null, afterReview: null };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDay = s => { const d = parse(s); d.setDate(d.getDate() + 1); return iso(d); };
  const nice = s => parse(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  const nights = r => Math.round((Date.UTC(...r.checkout.split("-").map((n, i) => i === 1 ? n - 1 : +n)) - Date.UTC(...r.checkin.split("-").map((n, i) => i === 1 ? n - 1 : +n))) / 864e5);
  const clock = t => { const [h, m] = t.split(":"); return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`; };

  /* Keep check-out after check-in on any form with both dates */
  function linkDates(form) {
    const a = form.elements.checkin, b = form.elements.checkout; a.min = iso(new Date()); b.min = addDay(a.min);
    const sync = () => { if (!/^\d{4}-/.test(a.value)) return; b.min = addDay(a.value); if (b.value && b.value <= a.value) b.value = b.min; };
    a.addEventListener("change", sync); return sync;
  }

  function validate(r) {
    const e = {}, today = iso(new Date());
    if (!r.name) e.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.email)) e.email = "Please enter a full email address, like name@example.com.";
    if (!/^\+[1-9]\d{7,14}$/.test(r.phone)) e.phone = "Start with + and your country code, like +63 917 000 0000.";
    if (!r.checkin) e.checkin = "Please choose your check-in date."; else if (r.checkin < today) e.checkin = "Check-in cannot be in the past.";
    if (!r.checkout) e.checkout = "Please choose your check-out date."; else if (r.checkin && r.checkout <= r.checkin) e.checkout = "Check-out must be after check-in.";
    if (!(r.adults >= 1)) e.adults = "At least 1 adult, please.";
    if (!(r.children >= 0)) e.children = "Enter 0 if there are no children.";
    const room = S.rooms[r.room];
    if (!room) e.room = "Please choose a stay, or Not sure yet.";
    else if (room.maxGuests && r.adults + r.children > room.maxGuests) e.room = `The ${room.name} is for up to ${room.maxGuests} guests. Please choose another option.`;
    if (!r.tuktuk) e.tuktuk = "Please tell us if you need the free tuktuk transfer.";
    return e;
  }

  const rows = r => [
    ["Name", r.name], ["Email", r.email], ["WhatsApp", r.phone],
    ["Check-in", nice(r.checkin)], ["Check-out", nice(r.checkout)], ["Nights", String(nights(r))],
    ["Stay", S.rooms[r.room].name], ...(S.rooms[r.room].rate ? [["Rate", r.checkin >= S.rateFrom && r.checkout <= S.rateUntil ? `₱${S.rooms[r.room].rate.toLocaleString("en-US")} per room, per night` : "Please tell me the rate for these dates"]] : []), ["Adults", String(r.adults)], ["Children", String(r.children)],
    ["Free tuktuk transfer (Port Barton town and back)", r.tuktuk], ["Arrival time in Port Barton town", r.arrival ? clock(r.arrival) : "Not sure yet"],
    ...(r.message ? [["Message", r.message]] : [])
  ];
  const message = r => `Hello ${S.name}, I would like to request a booking.\n\n${rows(r).map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nPlease let me know if this is available. Thank you.`;

  function init(form) {
    const out = document.getElementById("summary"), f = form.elements, sync = linkDates(form);
    form.hidden = false;
    const q = new URLSearchParams(location.search);
    for (const k of ["checkin", "checkout"]) if (/^\d{4}-\d\d-\d\d$/.test(q.get(k) || "")) f[k].value = q.get(k);
    if (S.rooms[q.get("room")]) f.room.value = q.get("room");
    if (/^\d{1,2}$/.test(q.get("adults") || "")) f.adults.value = q.get("adults");
    sync();
    const read = () => ({
      name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.replace(/[\s().-]/g, "").replace(/^00/, "+"),
      checkin: f.checkin.value, checkout: f.checkout.value, room: f.room.value, adults: f.adults.value === "" ? NaN : +f.adults.value,
      children: f.children.value === "" ? NaN : +f.children.value, tuktuk: f.tuktuk.value, arrival: f.arrival.value, message: f.message.value.trim()
    });
    const mark = (k, text) => {
      const el = document.getElementById("e-" + k); if (!el) return; el.textContent = text || "";
      const c = f[k]; (c instanceof RadioNodeList ? [...c] : [c]).forEach(n => text ? n.setAttribute("aria-invalid", "true") : n.removeAttribute("aria-invalid"));
    };
    form.addEventListener("change", e => { if (e.target.getAttribute("aria-invalid")) mark(e.target.name, validate(read())[e.target.name]); });
    form.addEventListener("submit", async ev => {
      ev.preventDefault();
      const r = read(), e = validate(r);
      ["name", "email", "phone", "checkin", "checkout", "room", "adults", "children", "tuktuk"].forEach(k => mark(k, e[k]));
      const first = Object.keys(e)[0];
      if (first) { const c = f[first]; (c instanceof RadioNodeList ? c[0] : c).focus(); return; }
      if (hooks.checkAvailability && !(await hooks.checkAvailability(r))) return;
      out.querySelector("dl").replaceChildren(...rows(r).flatMap(([k, v]) => { const t = document.createElement("dt"), d = document.createElement("dd"); t.textContent = k; d.textContent = v; return [t, d]; }));
      const text = message(r);
      out.querySelector("[data-send=wa]").href = `${S.whatsappLink}${S.whatsapp}&text=${encodeURIComponent(text)}`;
      out.querySelector("[data-send=mail]").href = `mailto:${S.email}?subject=${encodeURIComponent(`Booking request: ${r.name}, ${nice(r.checkin)}`)}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}`;
      form.hidden = true; out.hidden = false; out.querySelector("h3").focus({ preventScroll: true }); out.scrollIntoView({ block: "start" }); if (hooks.afterReview) hooks.afterReview(r);
    });
    out.querySelector("[data-edit]").addEventListener("click", () => { out.hidden = true; form.hidden = false; f.name.focus(); });
  }

  const full = document.getElementById("request"); if (full) init(full);
  const quick = document.getElementById("quick");
  if (quick) { linkDates(quick); quick.addEventListener("submit", e => { if (quick.elements.checkin.value && quick.elements.checkout.value && quick.elements.checkout.value <= quick.elements.checkin.value) { e.preventDefault(); quick.elements.checkout.focus(); } }); }
  return { hooks, validate, message, nights };
})();
