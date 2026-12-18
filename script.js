// Configurateur Prime — démo fonctionnelle
const FULL_PRICE = 6.99; // Prix de Prime complet

const SERVICES = [
  { id: "livraison", name: "Livraison", desc: "Rapide et gratuite",       price: 2.49, icon: "icon-livraison", iconSm: "icon-livraison-sm", usage: [10, "commande"] },
  { id: "video",     name: "Vidéo",     desc: "Films et séries inclus",   price: 2.49, icon: "icon-video",     iconSm: "icon-video-sm",     usage: [16, "session"] },
  { id: "musique",   name: "Musique",   desc: "Titres et podcasts",       price: 1.29, icon: "icon-musique" },
  { id: "jeux",      name: "Jeux",      desc: "Jeux offerts chaque mois", price: 0.79, icon: "icon-jeux" },
  { id: "lecture",   name: "Lecture",   desc: "E-books et magazines",     price: 0.79, icon: "icon-lecture" },
  { id: "photos",    name: "Photos",    desc: "Stockage illimité",        price: 0.49, icon: "icon-photos" },
];

// Services réellement utilisés sur 12 mois (données d'usage)
const USED = SERVICES.filter((s) => s.usage);

// État initial du configurateur : les services utilisés
const selected = new Set(USED.map((s) => s.id));

/* ---------- Mouvement : mêmes valeurs que les tokens CSS ---------- */
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const MOTION = {
  fast: 120,
  base: 200,
  slow: 320,
  stagger: 45,
  scene: 900,     // transitions plein écran (prototype Figma : 0,9 s "gentle")
  hold: 900,      // temps de lecture du pont (Figma : 0,5 s + 0,3 s + 0,6 s ≈ 1,4 s avec l'apparition)
  easeGentle: "cubic-bezier(.45, 0, .2, 1)",
  easeOut: "cubic-bezier(.2, .8, .2, 1)",
  easeIn: "cubic-bezier(.4, 0, 1, 1)",
  easeInOut: "cubic-bezier(.4, 0, .2, 1)",
};
const still = () => reduceMotion.matches;

// Petit wrapper Web Animations API : ne fait rien si mouvement réduit
function animate(el, keyframes, opts) {
  if (still() || !el.animate) return { finished: Promise.resolve() };
  return el.animate(keyframes, { fill: "none", ...opts });
}
// "Pop" discret pour signaler qu'une étiquette a changé
const pop = (el, delay = 0) =>
  animate(el, [{ opacity: 0, transform: "scale(.85)" }, { opacity: 1, transform: "none" }],
    { duration: MOTION.fast * 1.5, easing: MOTION.easeOut, delay });

/* ---------- Utilitaires ---------- */
const euro = (n) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const bindAll = (key, fn) => $$(`[data-bind="${key}"]`).forEach(fn);
const glyph = (file, cls = "glyph") => `<span class="${cls}" style="--src:url('assets/${file}.svg')" aria-hidden="true"></span>`;

// Date de renouvellement : dans un mois
// Date de renouvellement : celle de la maquette Figma (Bilan Prime)
const renewalText = "27 décembre 2026";

/* ---------- Écran 1 : constat d'usage ---------- */
const usedTotal = Math.min(USED.reduce((sum, s) => sum + s.price, 0), FULL_PRICE);

$("#usage").innerHTML = SERVICES.map((s, i) => {
  const [n, unit] = s.usage || [];
  return `
  <li class="tile reveal${s.usage ? " is-used" : ""}" style="--i:${5 + i}">
    <span class="tile__icon">${glyph(s.icon)}</span>
    <span class="tile__name">${s.name}</span>
    <span class="tile__stat">${s.usage ? `${n} ${unit}${n > 1 ? "s" : ""}` : "Pas utilisé"}</span>
  </li>`;
}).join("");

$('[data-bind="hero-title"]').innerHTML =
  `Vous payez ${SERVICES.length} services.<br>Vous en utilisez ${USED.length}.`;
bindAll("all-count", (el) => (el.textContent = `Aujourd'hui, ${SERVICES.length} services`));
bindAll("full-price", (el) => (el.textContent = euro(FULL_PRICE)));
bindAll("used-names", (el) => (el.textContent = USED.map((s) => s.name).join(" + ")));
bindAll("used-saving", (el) => (el.textContent = `${euro(FULL_PRICE - usedTotal)} de moins par mois`));
bindAll("used-total", (el) => (el.textContent = euro(usedTotal)));

/* ---------- Navigation entre les écrans ---------- */
function showScreen() {
  const screen = location.hash === "#composer" ? "compose" : "intro";
  $$("[data-show]").forEach((el) => (el.hidden = el.dataset.show !== screen));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", showScreen);
showScreen();

/* ---------- Rendu des cartes ---------- */
const grid = $("#services");
grid.innerHTML = SERVICES.map((s, i) => `
  <button type="button" class="card reveal" style="--i:${4 + i}" data-id="${s.id}" aria-pressed="false">
    <span class="card__top">
      <span class="card__icon">${glyph(s.icon)}</span>
      <span class="badge"></span>
    </span>
    <span class="card__name">${s.name}</span>
    <span class="card__desc">${s.desc}</span>
    <span class="card__price">${euro(s.price)}<small>/mois</small></span>
  </button>`).join("");

grid.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (card) toggle(card.dataset.id);
});

function toggle(id) {
  selected.has(id) ? selected.delete(id) : selected.add(id);
  render();
}

$('[data-action="select-all"]').addEventListener("click", () => {
  SERVICES.forEach((s) => selected.add(s.id));
  render();
});
$('[data-action="clear-all"]').addEventListener("click", () => {
  selected.clear();
  render();
});

/* ---------- Calculs ---------- */
function compute() {
  const chosen = SERVICES.filter((s) => selected.has(s.id));
  const subtotal = chosen.reduce((sum, s) => sum + s.price, 0);
  const total = Math.min(subtotal, FULL_PRICE); // Jamais plus cher que l'offre complète
  return {
    chosen,
    excluded: SERVICES.filter((s) => !selected.has(s.id)),
    subtotal,
    total,
    saving: FULL_PRICE - total,
    capped: subtotal > FULL_PRICE,
    percent: Math.round((total / FULL_PRICE) * 100),
  };
}

/* ---------- Récapitulatif : liste animée ligne par ligne ----------
   Au lieu de tout reconstruire, on ajoute / retire seulement
   les lignes concernées : entrée en ease-out, sortie en ease-in. */
const list = $("#recap-list");
const SM = Object.fromEntries(SERVICES.map((s) => [s.id, s.iconSm || s.icon]));

list.addEventListener("click", (e) => {
  const btn = e.target.closest(".remove");
  if (btn) toggle(btn.dataset.id);
});

function makeItem(s) {
  const li = document.createElement("li");
  li.className = "recap__item";
  li.dataset.id = s.id;
  li.innerHTML = `
    <span class="name">${glyph(SM[s.id], "glyph glyph--sm")}${s.name}</span>
    <span class="amount">${euro(s.price)}</span>
    <button type="button" class="remove" data-id="${s.id}">
      <img src="assets/icon-croix.svg" width="21" height="21" alt="">
    </button>`;
  return li;
}

// Les 6 services sont toujours listés : seule leur apparence change
// (inclus / non inclus), donc la carte garde une hauteur fixe.
list.replaceChildren(...SERVICES.map(makeItem));

function syncList() {
  list.querySelectorAll(".recap__item").forEach((li) => {
    const s = SERVICES.find((x) => x.id === li.dataset.id);
    const on = selected.has(s.id);
    li.classList.toggle("is-off", !on);
    li.querySelector(".remove").setAttribute("aria-label", `${on ? "Retirer" : "Ajouter"} ${s.name}`);
  });
}

/* ---------- Montants ----------
   Un seul montant est animé : le grand prix mensuel du récap (à droite).
   Il glisse de l'ancienne à la nouvelle valeur (durée "slow", ease-out)
   pour attirer l'œil au bon endroit. Tous les autres montants changent
   instantanément, pour ne pas disperser l'attention. */
let shownTotal = 0;
let tweenRaf = 0;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function tweenTotal(target) {
  const el = $('[data-bind="total-big"]');
  cancelAnimationFrame(tweenRaf);
  if (still()) { shownTotal = target; el.textContent = euro(target); return; }
  const from = shownTotal;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / MOTION.slow);
    shownTotal = from + (target - from) * easeOutCubic(t);
    el.textContent = euro(shownTotal);
    if (t < 1) tweenRaf = requestAnimationFrame(step);
  };
  tweenRaf = requestAnimationFrame(step);
}

function paintNumbers(r, n) {
  bindAll("total", (el) => (el.textContent = euro(r.total)));
  bindAll("subtotal", (el) => (el.textContent = euro(r.subtotal)));
  bindAll("percent", (el) => (el.textContent = `${r.percent} %`));
  const saving = $(".compose__title .saving[data-num]");
  if (saving) saving.textContent = euro(r.saving);
  const cta = $('[data-bind="cta"]');
  if (n) cta.textContent = `Valider mon Prime · ${euro(r.total)}/mois`;
}

/* ---------- Rendu global ---------- */
let first = true;
let lastTitleKind = null;
let lastCount = null;

function render() {
  const r = compute();
  const n = r.chosen.length;
  const motion = !first;

  // Cartes : la bordure / couleur passent en CSS, le badge "pop" quand il change
  let d = 0;
  $$(".card").forEach((card) => {
    const on = selected.has(card.dataset.id);
    const badge = card.querySelector(".badge");
    const label = on ? "INCLUS" : "+ AJOUTER";
    card.classList.toggle("is-on", on);
    card.setAttribute("aria-pressed", on);
    if (badge.textContent !== label) {
      badge.textContent = label;
      badge.classList.toggle("badge--solid", on);
      if (motion) { pop(badge, d); d += MOTION.stagger; }
    }
  });

  // Titre : fondu enchaîné seulement quand le message change de nature
  const kind = n === 0 ? "empty" : r.saving < 0.005 ? "full" : "saving";
  const title = $('[data-bind="title"]');
  if (kind !== lastTitleKind) {
    title.innerHTML =
      kind === "empty" ? "Composez votre Prime : choisissez vos services"
      : kind === "full" ? `Vous profitez de <span class="saving">Prime complet</span> au meilleur prix`
      : `Composez votre Prime et économisez <span class="saving" data-num>${euro(r.saving)}</span> par mois`;
    if (motion) animate(title, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
      { duration: MOTION.base, easing: MOTION.easeOut });
    lastTitleKind = kind;
  }

  syncList(r.chosen, motion);

  // Textes qui ne sont pas des montants
  const plural = n > 1 ? "s" : "";
  bindAll("count-text", (el) => (el.textContent = `${n} service${plural} sélectionné${plural}`));
  bindAll("count-badge", (el) => {
    el.textContent = `${n} SERVICE${plural.toUpperCase()}`;
    if (motion && n !== lastCount) pop(el);
  });
  lastCount = n;
  bindAll("excluded", (el) => {
    el.textContent = r.excluded.length ? "Non inclus : " + r.excluded.map((s) => s.name).join(", ") : "Tous les services sont inclus";
  });
  bindAll("renewal", (el) => (el.textContent = renewalText));

  const cap = $('[data-bind="cap"]');
  if (cap.hidden === r.capped) {
    cap.hidden = !r.capped;
    if (r.capped && motion) animate(cap, [{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }],
      { duration: MOTION.base, easing: MOTION.easeOut });
  }

  // Barre : transition CSS en scaleX
  bindAll("bar", (el) => el.style.setProperty("--p", r.percent / 100));

  // Bouton principal
  const cta = $('[data-bind="cta"]');
  cta.disabled = n === 0;
  if (!n) cta.textContent = "Sélectionnez au moins un service";

  // Montants
  paintNumbers(r, n);
  if (first) { shownTotal = r.total; $('[data-bind="total-big"]').textContent = euro(r.total); }
  else tweenTotal(r.total);

  first = false;
}

/* ---------- Validation : modale avec entrée / sortie ---------- */
const dialog = $("#confirm");

$('[data-action="validate"]').addEventListener("click", () => {
  const r = compute();
  const saving = r.saving >= 0.005 ? `, soit ${euro(r.saving)} de moins par mois` : "";
  if (persona.subscribed) {
    // Abonné (Thomas) : son abonnement change au prochain renouvellement
    $('[data-bind="confirm-title"]').textContent = "Votre Prime est à jour";
    $('[data-bind="confirm-text"]').textContent = `Votre abonnement passe à ${euro(r.total)}/mois${saving}.`;
    $('[data-bind="confirm-note"]').innerHTML = `Le nouveau prix s'applique à votre prochain renouvellement, le <strong>${renewalText}</strong>.`;
    $('[data-bind="confirm-cta"]').textContent = "Retour à mon abonnement";
  } else {
    // Non abonnée (Camille) : étape 1 terminée, on enchaîne sur les étapes 2 et 3 de son écran
    $('[data-bind="confirm-title"]').textContent = "Votre Prime est composé";
    $('[data-bind="confirm-text"]').textContent = `Profitez de 30 jours gratuits, puis ${euro(r.total)}/mois${saving}.`;
    $('[data-bind="confirm-note"]').textContent = "Sans engagement, résiliable à tout moment.";
    $('[data-bind="confirm-cta"]').textContent = "Créer mon compte Amazon";
  }
  $('[data-bind="confirm-list"]').innerHTML = r.chosen.map((s) => `<li>${s.name}</li>`).join("");
  dialog.showModal();

  // Entrée : la boîte se pose (ease-out), puis la coche se dessine, puis les pastilles arrivent
  animate(dialog, [{ opacity: 0, transform: "translateY(12px) scale(.97)" }, { opacity: 1, transform: "none" }],
    { duration: MOTION.slow, easing: MOTION.easeOut });
  animate(dialog, [{ opacity: 0 }, { opacity: 1 }],
    { duration: MOTION.slow, easing: MOTION.easeOut, pseudoElement: "::backdrop" });
  animate(dialog.querySelector(".modal__icon path"), [{ strokeDashoffset: 30 }, { strokeDashoffset: 0 }],
    { duration: MOTION.slow, easing: MOTION.easeOut, delay: MOTION.base, fill: "backwards" });
  dialog.querySelectorAll(".modal__list li").forEach((li, i) =>
    pop(li, MOTION.slow + i * MOTION.stagger));
});

// Sortie : plus courte que l'entrée, en ease-in, puis fermeture réelle
let closing = false;
function closeDialog() {
  if (closing) return;
  closing = true;
  animate(dialog, [{ opacity: 1 }, { opacity: 0 }],
    { duration: MOTION.base, easing: MOTION.easeIn, fill: "forwards", pseudoElement: "::backdrop" });
  animate(dialog, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(8px) scale(.98)" }],
    { duration: MOTION.base, easing: MOTION.easeIn, fill: "forwards" })
    .finished.then(() => {
      dialog.close();
      dialog.getAnimations?.().forEach((a) => a.cancel());
      closing = false;
    });
}
dialog.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); closeDialog(); });
dialog.addEventListener("cancel", (e) => { e.preventDefault(); closeDialog(); });      // touche Échap
dialog.addEventListener("click", (e) => {                                            // clic sur le fond
  const r = dialog.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside) closeDialog();
});

// Une fois l'entrée de page jouée, on retire .reveal : sinon l'animation
// (fill: both) bloquerait les transform du hover / press.
document.addEventListener("animationend", (e) => {
  if (e.animationName === "rise") e.target.classList.remove("reveal");
});

/* ---------- Entrée échelonnée de chaque écran ----------
   Rejouée à chaque changement d'écran, dans l'ordre de lecture :
   titre → action principale → contenu → liens secondaires. */
const ENTRANCE = {
  intro:   [".hero__text", ".offer", ".usage__head", ".tile", ".alt"],
  compose: [".compose__head", ".card", ".recap", ".conditions"],
};
let firstEntrance = true;

function playEntrance() {
  const screen = location.hash === "#composer" ? "compose" : "intro";
  // Au premier chargement, l'en-tête / nav / résumé (index 0 à 2) passent d'abord
  let i = firstEntrance ? 3 : 0;
  firstEntrance = false;
  ENTRANCE[screen].forEach((sel) => {
    $$(`main[data-show="${screen}"] ${sel}`).forEach((el) => {
      el.classList.remove("reveal");
      void el.offsetWidth; // relance l'animation CSS
      el.style.setProperty("--i", Math.min(i++, 12)); // on plafonne pour ne pas faire attendre
      el.classList.add("reveal");
    });
  });
}
window.addEventListener("hashchange", playEntrance);
playEntrance();

/* ---------- Profils de démo ----------
   Thomas : abonné sur le point de résilier (par défaut).
   Camille : ancienne abonnée → ouvrir la page avec ?user=camille */
const PERSONAS = {
  thomas:  { first: "Thomas",  full: "Thomas Martin", subscribed: true },
  camille: { first: "Camille", full: "Camille Leroy", subscribed: false },
};
const persona = PERSONAS[new URLSearchParams(location.search).get("user")] || PERSONAS.thomas;

$$(".account__hello").forEach((el) => (el.textContent = `Bonjour ${persona.first}`));
$(".avatar").textContent = persona.first[0];
$(".summary__name").textContent = persona.full;

// Chaque profil a son propre écran 1 : on retire celui de l'autre
const personaKey = persona === PERSONAS.camille ? "camille" : "thomas";
$$("[data-for]").forEach((el) => { if (el.dataset.for !== personaKey) el.remove(); });

// En-têtes (maquettes Figma) :
// - Thomas : en-tête Amazon.fr sur ses deux écrans (Bilan + « ÉTAPE 2 » configurateur)
// - Camille : en-tête Amazon.fr sur l'écran 1, barre « prime. » sur le configurateur
if (persona.subscribed) {
  const amz = $(".amzbar");
  amz.removeAttribute("data-show");
  amz.hidden = false;
  $(".topbar").remove();
}

if (!persona.subscribed) {
  // Écran 1 de Camille : catalogue des six services à la carte
  $("#catalog-tiles").innerHTML = SERVICES.map((s, i) => `
    <li class="tile tile--offer reveal" style="--i:${5 + i}">
      <span class="tile__icon">${glyph(s.icon)}</span>
      <span class="tile__name">${s.name}</span>
      <span class="tile__stat">${s.desc}</span>
      <span class="tile__price">${euro(s.price)}<small>/mois</small></span>
    </li>`).join("");

  // Pas encore abonnée : pas de résumé d'abonnement sur l'écran 1,
  // et l'onglet actif s'appelle « Essayer Prime » (maquette Figma)
  const summary = $(".summary");
  const tab = $(".primenav a.is-active");
  const syncChrome = () => {
    const intro = location.hash !== "#composer";
    summary.hidden = intro;
    tab.textContent = intro ? "Essayer Prime" : "Gérer mon abonnement";
  };
  window.addEventListener("hashchange", syncChrome);
  syncChrome();
}

// Changement de compte (démo) : un clic sur « Bonjour … / Compte et listes »
// bascule vers l'autre profil et repart de son écran de base (écran 1, état initial).
const otherKey = persona === PERSONAS.thomas ? "camille" : "thomas";
$$(".account, .amzbar__account").forEach((el) => {
  el.classList.add("account-switch");
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.setAttribute("title", `Passer sur le compte de ${PERSONAS[otherKey].first}`);
  const go = () => {
    const url = `${location.pathname}?user=${otherKey}`;
    // Sortie rapide (ease-in) puis rechargement sur l'autre profil
    animate(document.body, [{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.base, easing: MOTION.easeIn, fill: "forwards" });
    setTimeout(() => location.assign(url), still() ? 0 : MOTION.base);
  };
  el.addEventListener("click", go);
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
  });
});

/* ---------- Pont de transition (non abonné uniquement) ----------
   Reprend le prototype Figma « Camille · transition 1 → 2 → configurateur » :
   1. l'ancienne page s'efface (ease-in) pendant que le pont apparaît en fondu
   2. on laisse le temps de lire la phrase
   3. la nouvelle interface arrive : le pont s'estompe (durée "scene", gentle)
      pendant que le configurateur joue son entrée échelonnée. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bridging = false;

async function bridgeTo(hash) {
  if (bridging) return;
  bridging = true;

  const bridge = document.createElement("div");
  bridge.className = "bridge";
  bridge.setAttribute("role", "status");
  bridge.innerHTML = `
    <div class="bridge__text">
      <p class="bridge__kicker">${persona.first}, et si vous repreniez Prime…</p>
      <p class="bridge__title">à votre façon ?</p>
    </div>`;
  const [kicker, title] = bridge.querySelectorAll("p");
  const oldPage = $('main[data-show="intro"]');

  // 1. Sortie de l'ancienne page + apparition du pont
  const leave = animate(oldPage, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-16px)" }],
    { duration: MOTION.slow, easing: MOTION.easeIn, fill: "forwards" });
  document.body.appendChild(bridge);
  animate(bridge, [{ opacity: 0 }, { opacity: 1 }],
    { duration: MOTION.slow, easing: MOTION.easeInOut, fill: "backwards" });
  animate(kicker, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
    { duration: MOTION.slow, easing: MOTION.easeOut, delay: MOTION.base, fill: "backwards" });
  animate(title, [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
    { duration: MOTION.slow * 1.5, easing: MOTION.easeOut, delay: MOTION.base + MOTION.stagger * 3, fill: "backwards" });

  // 2. Lecture
  await wait(MOTION.slow + MOTION.hold);

  // 3. La nouvelle interface arrive sous le pont qui s'estompe
  location.hash = hash;
  leave.cancel?.();
  animate(bridge.firstElementChild, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-20px) scale(.97)" }],
    { duration: MOTION.scene * 0.6, easing: MOTION.easeIn, fill: "forwards" });
  animate(bridge, [{ opacity: 1 }, { opacity: 0 }],
    { duration: MOTION.scene, easing: MOTION.easeGentle, fill: "forwards" });

  // On s'appuie sur un minuteur (et pas sur la fin de l'animation)
  // pour que le pont disparaisse toujours, même si l'onglet est en arrière-plan.
  await wait(still() ? 0 : MOTION.scene);
  bridge.remove();
  bridging = false;
}

// "Composer mon Prime" depuis l'écran 1 : pont pour un non-abonné, accès direct sinon
document.addEventListener("click", (e) => {
  const link = e.target.closest('main[data-show="intro"] a[href="#composer"]');
  if (!link || persona.subscribed) return;
  e.preventDefault();
  bridgeTo("#composer");
});

render();
