"use strict";
const WHATSAPP = "923012481127";
const CABINS = [
  {id:"sod", name:"Turf-Roof Fjord Cabin", img:"assets/cabin-sod.jpg", price:145, sleeps:4, beds:"2 bedrooms", kind:"fjordfront", tags:["Fjordfront","Grass roof","Fireplace"], desc:"A weathered timber cabin with a living grass roof, birch trees at the door and glass-clear water below."},
  {id:"red", name:"The Red Boathouse", img:"assets/cabin-red.jpg", price:120, sleeps:3, beds:"1 bedroom + loft", kind:"fjordfront", tags:["Fjordfront","Rowboat","Waterfall view"], desc:"The classic red cabin on the rocks — your own dock, a rowboat, and a waterfall across the fjord."},
  {id:"aframe", name:"Treetop A-Frame", img:"assets/cabin-aframe.jpg", price:210, sleeps:2, beds:"1 bedroom", kind:"forest", tags:["Forest","Glass gable","Stargazing"], desc:"Raised among the pines on slim steel legs, glowing warm against blue winter dusk. Built for two."},
  {id:"glass", name:"Aurora Glass Cabin", img:"assets/cabin-glass.jpg", price:240, sleeps:2, beds:"1 bedroom", kind:"fjordfront", tags:["Fjordfront","Glass walls","Northern lights"], desc:"Floor-to-ceiling glass over still water. On clear nights the aurora does the decorating."},
  {id:"twin", name:"Hillside Twin Cabins", img:"assets/cabin-twin.jpg", price:185, sleeps:6, beds:"3 bedrooms", kind:"family", tags:["Sleeps 6","Two cabins","Big deck"], desc:"Two dark timber cabins on one green hillside — grandparents in one, kids in the other, fjord for everyone."},
  {id:"snow", name:"Snowline Forest Cabin", img:"assets/cabin-snow.jpg", price:165, sleeps:5, beds:"2 bedrooms + loft", kind:"forest", tags:["Forest","Ski trails","Wood stove"], desc:"Deep snow, tall spruce and a triangular window full of white. Ski out, sauna back, sleep hard."}
];
const EXTRAS = {
  breakfast:{label:"Fjord breakfast basket", price:18, per:"guest-night"},
  sauna:{label:"Private floating sauna", price:35, per:"stay"},
  hottub:{label:"Wood-fired hot tub", price:45, per:"stay"},
  late:{label:"Late check-out 2 pm", price:25, per:"stay"}
};
const CLEANING = 40, EXTRA_GUEST = 15;
const eur = n => "€" + Math.round(n).toLocaleString("en-IE");

function nightsBetween(a, b){
  const ms = Date.parse(b + "T12:00:00") - Date.parse(a + "T12:00:00");
  return Math.round(ms / 86400000);
}
function calcBooking(cabin, checkIn, checkOut, guests, extraIds){
  const nights = nightsBetween(checkIn, checkOut);
  const valid = Number.isFinite(nights) && nights > 0;
  const n = valid ? nights : 0;
  const stay = cabin.price * n;
  const extraGuests = Math.max(0, guests - 2);
  const guestFee = extraGuests * EXTRA_GUEST * n;
  const extras = (extraIds || []).map(id => {
    const e = EXTRAS[id];
    const amount = e.per === "guest-night" ? e.price * guests * n : (n > 0 ? e.price : 0);
    return {id, label:e.label, amount};
  });
  const extrasTotal = extras.reduce((s, e) => s + e.amount, 0);
  const cleaning = n > 0 ? CLEANING : 0;
  return {nights:n, valid, stay, guestFee, extraGuests, extras, extrasTotal, cleaning,
          total: stay + guestFee + extrasTotal + cleaning,
          overCapacity: guests > cabin.sleeps};
}
if (typeof module !== "undefined" && module.exports) module.exports = {CABINS, EXTRAS, calcBooking, nightsBetween};

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const state = {cabinId:"sod", guests:2, filter:"all"};
  const cabin = () => CABINS.find(c => c.id === state.cabinId);
  const iso = d => d.toISOString().slice(0, 10);

  // Dates: default +14 / +17 days
  const today = new Date(); const inD = new Date(today); inD.setDate(inD.getDate() + 14);
  const outD = new Date(today); outD.setDate(outD.getDate() + 17);
  $("checkIn").value = iso(inD); $("checkOut").value = iso(outD);
  $("checkIn").min = iso(today); $("checkOut").min = iso(today);

  // Marquee
  const words = ["Fjordfront cabins","Wood fire","Floating sauna","Hot tub in the snow","Aurora nights","25 min from Bergen"];
  const seq = words.map(w => `<span>${w}</span><em>fjordstay</em>`).join("");
  $("marqueeTrack").innerHTML = seq + seq;

  // Cabin rail
  function renderRail(){
    const list = CABINS.filter(c => state.filter === "all" || c.kind === state.filter ||
      (state.filter === "family" && c.sleeps >= 4));
    $("rail").innerHTML = list.map(c => `
      <article class="card ${c.id === state.cabinId ? "selected" : ""}" data-id="${c.id}">
        <div class="ph"><img loading="lazy" src="${c.img}" alt="${c.name}"></div>
        <div class="card-body">
          <div class="card-top"><h3>${c.name}</h3><p class="price">${eur(c.price)} <small>/ night</small></p></div>
          <p>${c.desc}</p>
          <div class="tags"><span>Sleeps ${c.sleeps}</span>${c.tags.map(t => `<span>${t}</span>`).join("")}</div>
          <button class="btn" type="button" data-select="${c.id}">${c.id === state.cabinId ? "Selected — price it below" : "Select this cabin"}</button>
        </div>
      </article>`).join("");
    $("rail").querySelectorAll("[data-select]").forEach(b =>
      b.addEventListener("click", () => selectCabin(b.dataset.select, true)));
  }
  $("cabinSelect").innerHTML = CABINS.map(c =>
    `<option value="${c.id}">${c.name} — ${eur(c.price)}/night, sleeps ${c.sleeps}</option>`).join("");

  let toastTimer;
  function toast(msg){
    const t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  }

  function selectCabin(id, announce){
    state.cabinId = id; $("cabinSelect").value = id;
    renderRail(); update();
    if (announce) toast(cabin().name + " selected — now pick your dates.");
  }

  function current(){
    const extraIds = [...document.querySelectorAll(".extra:checked")].map(x => x.value);
    return calcBooking(cabin(), $("checkIn").value, $("checkOut").value, state.guests, extraIds);
  }
  function linesHTML(r){
    const c = cabin();
    let rows = [
      [`${eur(c.price)} × ${r.nights} night${r.nights === 1 ? "" : "s"}`, eur(r.stay)],
      ["Cleaning fee", eur(r.cleaning)]
    ];
    if (r.guestFee) rows.push([`Extra guests (${r.extraGuests} × ${eur(EXTRA_GUEST)} × ${r.nights} nights)`, eur(r.guestFee)]);
    r.extras.forEach(e => rows.push([e.label, eur(e.amount)]));
    return rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  }

  function update(){
    const c = cabin(), r = current();
    $("guestCount").textContent = state.guests;
    $("guestHint").textContent = `sleeps ${c.sleeps} · ${c.beds}`;
    $("summaryImg").src = c.img; $("summaryImg").alt = c.name;
    $("drawerImg").src = c.img; $("drawerImg").alt = c.name;
    $("summaryName").textContent = c.name;
    $("drawerName").textContent = c.name;
    $("summaryMeta").textContent = r.valid
      ? `${$("checkIn").value} → ${$("checkOut").value} · ${r.nights} night${r.nights === 1 ? "" : "s"} · ${state.guests} guest${state.guests === 1 ? "" : "s"}`
      : "Pick valid dates to see your total";
    $("summaryLines").innerHTML = linesHTML(r);
    $("drawerLines").innerHTML = linesHTML(r);
    $("summaryTotal").textContent = eur(r.total);
    $("drawerTotal").textContent = eur(r.total);
    $("navBadge").textContent = r.valid ? `${r.nights} night${r.nights === 1 ? "" : "s"} · ${eur(r.total)}` : "pick dates";

    const h = $("helperText"); h.classList.remove("warn");
    if (!r.valid){
      h.textContent = "Check-out must be after check-in — nudge the dates and the total will rebuild itself.";
      h.classList.add("warn");
    } else if (r.overCapacity){
      const bigger = CABINS.filter(x => x.sleeps >= state.guests).sort((a, b) => a.price - b.price)[0];
      h.textContent = `${state.guests} guests is over ${c.name}'s limit of ${c.sleeps}.` +
        (bigger ? ` ${bigger.name} sleeps ${bigger.sleeps} from ${eur(bigger.price)}/night.` : " Split across two cabins — ask the host.");
      h.classList.add("warn");
    } else if (r.nights >= 7){
      h.textContent = `${r.nights} nights — a proper fjord week. Long stays often earn a host discount; ask on WhatsApp.`;
    } else if (r.extras.length){
      h.textContent = `${r.nights} night${r.nights === 1 ? "" : "s"} at ${c.name} with ${r.extras.map(e => e.label.toLowerCase()).join(", ")}. Total ${eur(r.total)} (demo).`;
    } else {
      h.textContent = `${r.nights} night${r.nights === 1 ? "" : "s"} at ${c.name} for ${state.guests} guest${state.guests === 1 ? "" : "s"} — ${eur(r.total)} all-in (demo). Add the sauna or hot tub for the full ritual.`;
    }
    return r;
  }

  // Events
  $("cabinSelect").addEventListener("change", e => selectCabin(e.target.value, false));
  ["checkIn", "checkOut"].forEach(id => $(id).addEventListener("change", () => {
    const r = update();
    if (r.valid) toast(`${r.nights} nights — total ${eur(r.total)} (demo).`);
  }));
  document.querySelectorAll(".extra").forEach(x => x.addEventListener("change", update));
  $("guestPlus").addEventListener("click", () => { if (state.guests < 10) state.guests++; update(); });
  $("guestMinus").addEventListener("click", () => { if (state.guests > 1) state.guests--; update(); });
  $("filters").addEventListener("click", e => {
    const b = e.target.closest("[data-filter]"); if (!b) return;
    state.filter = b.dataset.filter;
    document.querySelectorAll(".chip").forEach(ch => ch.classList.toggle("active", ch === b));
    renderRail();
  });

  // Rail arrows + drag
  const rail = $("rail");
  $("railNext").addEventListener("click", () => rail.scrollBy({left: 430, behavior: "smooth"}));
  $("railPrev").addEventListener("click", () => rail.scrollBy({left: -430, behavior: "smooth"}));
  let drag = null;
  rail.addEventListener("pointerdown", e => { drag = {x: e.clientX, left: rail.scrollLeft}; rail.classList.add("dragging"); });
  rail.addEventListener("pointermove", e => { if (drag) rail.scrollLeft = drag.left - (e.clientX - drag.x); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev =>
    rail.addEventListener(ev, () => { drag = null; rail.classList.remove("dragging"); }));

  // Drawer
  function openDrawer(){
    const r = current();
    if (!r.valid){ toast("Fix the dates first — check-out after check-in."); $("booking").scrollIntoView({behavior:"smooth"}); return; }
    update();
    $("drawer").classList.add("open"); $("drawer").setAttribute("aria-hidden", "false");
    $("scrim").hidden = false;
  }
  function closeDrawer(){
    $("drawer").classList.remove("open"); $("drawer").setAttribute("aria-hidden", "true");
    $("scrim").hidden = true;
  }
  $("openDrawer").addEventListener("click", openDrawer);
  $("navBook").addEventListener("click", openDrawer);
  $("closeDrawer").addEventListener("click", closeDrawer);
  $("scrim").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });

  function whatsApp(){
    const r = current(), c = cabin();
    if (!r.valid){ toast("Fix the dates first — check-out after check-in."); return; }
    const name = ($("guestName").value || "").trim();
    const note = ($("guestNote").value || "").trim();
    const lines = [
      "Hello FjordStay Cabins, I would like to book:",
      `Cabin: ${c.name}`,
      `Check-in: ${$("checkIn").value}`,
      `Check-out: ${$("checkOut").value} (${r.nights} nights)`,
      `Guests: ${state.guests}`,
      ...r.extras.map(e => `Extra: ${e.label} (${eur(e.amount)})`),
      `Total shown on website: ${eur(r.total)} (demo price)`,
      name ? `Name: ${name}` : null,
      note ? `Note: ${note}` : null,
      "Please confirm availability and final price."
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines)}`, "_blank");
    toast("Opening WhatsApp with your booking written out.");
  }
  $("sendWhats").addEventListener("click", whatsApp);
  $("whatsDirect").addEventListener("click", whatsApp);

  // Nav shrink + pinned hero zoom + reveal
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroWrap = $("heroWrap"), heroImg = $("heroImg"), heroCopy = $("heroCopy");
  function onScroll(){
    $("nav").classList.toggle("shrunk", scrollY > 60);
    if (reduced) return;
    const rect = heroWrap.getBoundingClientRect();
    const total = heroWrap.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -rect.top / total));
    heroImg.style.transform = `scale(${1.02 + p * 0.38}) translateY(${p * 4}%)`;
    heroCopy.style.opacity = String(Math.max(0, 1 - p * 1.7));
    heroCopy.style.transform = `translateY(${-p * 70}px)`;
  }
  addEventListener("scroll", onScroll, {passive: true});
  onScroll();
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); }
  }), {threshold: .12});
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  renderRail(); update();
}
