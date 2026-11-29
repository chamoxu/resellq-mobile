// ResellQ mobile : interface (pages, feuilles, formulaires).
import * as calc from './calc.js';
import * as S from './store.js';
import * as A from './rules.js';
import * as AI from './ai.js';
import * as CA from './claude-app.js';

export const VERSION = '1.2.1';
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtEur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const fmtEur0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
// Espace fine insécable (U+202F) remplacée : certaines polices l'affichent sans largeur.
const eur = (n) => fmtEur.format(calc.num(n)).replace(/\u202f/g, '\u00a0');
const eur0 = (n) => (Math.abs(calc.num(n)) >= 1000 ? fmtEur0.format(calc.num(n)).replace(/\u202f/g, '\u00a0') : eur(n));
const signed = (n) => (n > 0 ? '+' : '') + eur(n);
const pct = (x) => (x === null || x === undefined || !isFinite(x) ? '–' : Math.round(x * 100) + ' %');
const cls = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
const dateFr = (d) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '');
const amount = (v) => calc.parseAmount(v);
const isStandalone = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ---------------------------------------------------------------- Icônes (traits simples, 24 px)
const I = {
  home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  tag: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle cx="8.5" cy="8.5" r="1.5"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  cart: '<path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L20 7H6"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>',
  download: '<path d="M12 4v11M8 11l4 4 4-4"/><path d="M5 19h14"/>',
  truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  camera: '<path d="M4 8.5a1.5 1.5 0 0 1 1.5-1.5h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.3-4.3L4 9M4 4v5h5M4 13a8 8 0 0 0 14.3 4.3L20 15M20 20v-5h-5"/>',
};
const icon = (n, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${I[n]}</svg>`;

// ---------------------------------------------------------------- Petits outils d'interface
let toastTimer;
export function toast(msg, ok = true) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.className = 'toast show' + (ok ? ' ok' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = 'toast'; }, 2600);
}

/** Ouvre une feuille en bas de l'écran. Renvoie l'élément .sheet et une fonction de fermeture. */
function sheet(title, html, { onClose } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-head"><h2>${esc(title)}</h2>
    <button class="icon-btn" data-close aria-label="Fermer">${icon('close')}</button></div><div class="sheet-body">${html}</div></div>`;
  document.body.appendChild(wrap);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => wrap.classList.add('open'));
  const el = $('.sheet', wrap);
  const close = () => {
    wrap.classList.remove('open');
    setTimeout(() => { wrap.remove(); if (!$('.sheet-wrap')) document.body.style.overflow = ''; }, 260);
    onClose && onClose();
  };
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  return { el, close };
}

const field = (label, input) => `<label class="f"><span>${label}</span>${input}</label>`;
const money = (name, value = '', ph = '0') => `<div class="euro"><input name="${name}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${value === null || value === undefined ? '' : esc(String(value).replace('.', ','))}"></div>`;
const text = (name, value = '', ph = '', extra = '') => `<input name="${name}" autocomplete="off" placeholder="${esc(ph)}" value="${esc(value ?? '')}" ${extra}>`;
const seg = (name, options, value) => `<div class="seg" data-seg="${name}">${Object.entries(options).map(([k, v]) => `<button type="button" data-v="${k}" class="${k === value ? 'on' : ''}">${esc(v)}</button>`).join('')}</div><input type="hidden" name="${name}" value="${esc(value)}">`;
const choices = (name, options, value) => `<div class="choices" data-seg="${name}">${Object.entries(options).map(([k, v]) => `<button type="button" data-v="${k}" class="${k === value ? 'on' : ''}">${esc(v)}</button>`).join('')}</div><input type="hidden" name="${name}" value="${esc(value)}">`;
function bindSegs(root, onChange) {
  $$('[data-seg]', root).forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    $$('button', g).forEach((x) => x.classList.toggle('on', x === b));
    const input = g.nextElementSibling; input.value = b.dataset.v;
    onChange && onChange(g.dataset.seg, b.dataset.v);
  }));
}
const formData = (form) => Object.fromEntries(new FormData(form).entries());
const platformDot = (p) => `<span class="dot ${esc(p)}"></span>${esc(S.PLATFORMS[p] || p)}`;
const categories = () => [...new Set(S.db.items.map((i) => i.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
const brands = () => [...new Set(S.db.items.map((i) => i.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
const datalist = (id, values) => `<datalist id="${id}">${values.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`;

function itemStatusPill(st) {
  const kind = { en_vente: 'ok', pret: 'info', a_preparer: '', reserve: 'warn', retour: 'bad', perdu: 'bad', vendu: 'ok', expedie: 'info', livre: 'ok', retire: '' }[st] || '';
  return `<span class="pill ${kind}">${esc(S.ITEM_STATUSES[st] || st)}</span>`;
}
function salePills(s) {
  const out = [];
  if (s.status === 'annulee') return '<span class="pill">Annulée</span>';
  if (s.status === 'retournee') out.push('<span class="pill bad">Retour</span>');
  else if (s.delivery_status === 'a_expedier') out.push('<span class="pill warn">À expédier</span>');
  else if (s.delivery_status === 'expedie') out.push('<span class="pill info">Expédié</span>');
  else if (s.delivery_status === 'livre') out.push('<span class="pill ok">Livré</span>');
  if (s.payment_status === 'en_attente') out.push('<span class="pill">Paiement en attente</span>');
  return out.join('');
}

// ---------------------------------------------------------------- Sauvegarde : état et rappel
const DAY = 86400000;
function backupState() {
  const last = S.db.meta.last_backup || 0;
  const change = S.db.meta.last_change || 0;
  const every = Number(S.db.meta.reminder_days || 7);
  const hasData = S.db.items.some((i) => !i._demo) || S.db.sales.some((s) => !s._demo);
  const stale = hasData && change > last && Date.now() - last > every * DAY;
  return { last, change, every, stale, unsaved: hasData && change > last, pending: S.pendingCount() };
}
const ago = (t) => {
  if (!t) return 'jamais';
  const d = Math.floor((Date.now() - t) / DAY);
  if (d <= 0) return 'aujourd\'hui'; if (d === 1) return 'hier'; return `il y a ${d} jours`;
};

/** Partage (iPhone : Fichiers, Mail, WhatsApp…) ou télécharge des fichiers. */
async function shareFiles(files, title) {
  const objs = files.map((f) => new File([f.text], f.name, { type: f.type }));
  if (navigator.canShare && navigator.canShare({ files: objs })) {
    try { await navigator.share({ files: objs, title }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  for (const f of objs) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  return true;
}
const stamp = () => { const d = new Date(); return `${S.today()}_${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`; };

async function exportFull() {
  const data = S.backup();
  const ok = await shareFiles([{ name: `resellq-iphone-${stamp()}.json`, text: JSON.stringify(data, null, 1), type: 'application/json' }], 'Sauvegarde ResellQ');
  if (ok) { await S.setMeta('last_backup', Date.now()); toast('Sauvegarde prête'); render(); }
}

async function exportPending() {
  const files = S.pendingCsv();
  if (!files.length) return toast('Rien de nouveau à envoyer', false);
  const named = files.map((f) => ({ name: `resellq-iphone-${f.kind === 'items' ? '1-articles' : '2-ventes'}-${stamp()}.csv`, text: f.text, type: 'text/csv' }));
  const ok = await shareFiles(named, 'Nouveautés ResellQ');
  if (!ok) return;
  const { close } = sheet('Fichiers envoyés ?', `
    <p>Une fois les fichiers enregistrés (Fichiers, iCloud Drive, mail à toi-même…), importe-les sur le PC dans <b>Import / Export</b>, dans cet ordre :</p>
    <ol class="steps">${files.map((f) => `<li>${f.kind === 'items' ? `<b>Articles</b> (${f.rows})` : `<b>Ventes</b> (${f.rows})`}</li>`).join('')}</ol>
    <p class="muted small">En les marquant comme envoyés, ils ne seront pas proposés une deuxième fois.</p>
    <div class="actions"><button class="btn" data-close>Pas encore</button><button class="btn primary" id="markSent">Marquer envoyés</button></div>`);
  $('#markSent').addEventListener('click', async () => { await S.markSent(); close(); toast('Marqués comme envoyés'); render(); });
}

function importBackup() {
  const inp = document.createElement('input');
  inp.type = 'file'; // Pas de filtre : iOS grise parfois les .json. Le contenu est vérifié à l'ouverture.
  inp.addEventListener('change', async () => {
    const f = inp.files[0]; if (!f) return;
    let data, info;
    try { data = JSON.parse(await f.text()); info = S.checkBackup(data); } catch (e) { return toast(e.message.startsWith('Ce fichier') ? e.message : 'Fichier illisible', false); }
    const p = S.pending();
    const warn = p.items.length + p.sales.length
      ? `<div class="banner">${icon('alert')}<div><b>${p.items.length + p.sales.length} élément(s) saisis ici n'ont pas été envoyés au PC.</b>Ils seront effacés. Envoie-les d'abord (bouton « Envoyer les nouveautés »), sauf si ce fichier vient de ce téléphone.</div></div>` : '';
    const { el, close } = sheet('Remplacer les données ?', `${warn}
      <div class="card"><div class="kv"><span>Articles</span><span>${info.items}</span></div><div class="kv"><span>Ventes</span><span>${info.sales}</span></div>
      <div class="kv"><span>Achats</span><span>${info.purchases}</span></div><div class="kv"><span>Créée le</span><span>${info.exported_at ? new Date(info.exported_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '–'}</span></div></div>
      <p class="muted small">Toutes les données actuelles du téléphone sont remplacées par celles du fichier.</p>
      <div class="actions"><button class="btn" data-close>Annuler</button><button class="btn primary" id="doRestore">Remplacer</button></div>`);
    $('#doRestore', el).addEventListener('click', async () => { await S.restore(data); close(); toast('Données importées'); render(); });
  });
  inp.click();
}

// ---------------------------------------------------------------- Pages
const routes = { '': home, stock, ventes, calcul, reglages, analyse };
const TITLES = { analyse: 'Analyse photo', stock: 'Stock', ventes: 'Ventes', calcul: 'Calculateur', reglages: 'Sauvegarde et réglages' };
let current = '';

export function render() {
  const r = location.hash.replace(/^#\/?/, '').split('?')[0];
  const page = routes[r] ? r : '';
  const keepScroll = page === current;
  const y = window.scrollY;
  current = page;
  $$('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.r === page));
  const bs = backupState();
  const top = page === ''
    ? `<img src="icons/logo-mark.png" alt=""><h1><span class="brand-name">resell<b>q</b></span></h1>`
    : (page === 'reglages' || page === 'analyse' ? `<a class="icon-btn" href="#/" aria-label="Retour">${icon('back')}</a>` : '') + `<h1>${TITLES[page]}</h1>`;
  $('#top').innerHTML = `${top}<a class="icon-btn" href="#/reglages" aria-label="Sauvegarde et réglages">${icon('gear')}${bs.stale || bs.pending ? '<span class="badge"></span>' : ''}</a>`;
  const main = $('#main');
  main.innerHTML = '';
  if (!keepScroll) main.classList.remove('page-in'), void main.offsetWidth, main.classList.add('page-in');
  routes[page](main);
  if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
}

// ----- Accueil
function home(main) {
  const st = S.monthStats();
  const bs = backupState();
  const real = st.real, est = st.estimated;
  const empty = !S.db.items.length && !S.db.sales.length;
  let html = '';
  if (!isStandalone() && isIos()) {
    html += `<div class="banner info">${icon('info')}<div><b>Installe ResellQ sur ton iPhone</b>Touche ${icon('share', 'class="ios-share"')} <b>Partager</b> en bas de Safari, puis <b>Sur l'écran d'accueil</b>. Tes données y seront mieux protégées.</div></div>`;
  }
  if (bs.stale) {
    html += `<div class="banner">${icon('alert')}<div><b>Pense à sauvegarder</b>Dernière sauvegarde : ${ago(bs.last)}. Safari peut effacer les données d'une app peu utilisée : une copie sur ton PC ou dans iCloud te protège.
      <div><a class="btn sm primary" href="#/reglages">Sauvegarder maintenant</a></div></div></div>`;
  }
  const goalLabel = st.period === 'since' ? 'Objectif' : 'Objectif du mois';
  html += `<div class="card goal"><div class="muted small" style="font-weight:500">${goalLabel} · bénéfice réel</div>
    <div><span class="big ${real < 0 ? 'neg' : ''}">${eur0(real)}</span> <span class="of">/ ${eur0(st.goal)}</span></div>
    <div class="bar"><i class="est" style="width:${Math.max(0, Math.min(100, est / st.goal * 100))}%"></i><i style="width:${Math.max(0, Math.min(100, real / st.goal * 100))}%"></i></div>
    <div class="legend"><span>Estimé <b>${eur0(est)}</b></span><span>Reste <b>${eur0(Math.max(0, st.goal - real))}</b></span></div></div>`;
  html += `<a class="btn primary block scan" href="#/analyse">${icon('camera')}Analyser un objet en photo</a>`;
  html += `<div class="quick">
    <button data-act="buy">${icon('cart')}Achat</button>
    <button data-act="sell">${icon('tag')}Vente</button>
    <button data-act="calc">${icon('calc')}Calculer</button></div>`;
  html += `<div class="kpis">
    <div class="kpi"><div class="label">Valeur du stock</div><div class="value">${eur0(st.stockValue)}</div><div class="sub">${st.stockCount} article${st.stockCount > 1 ? 's' : ''}${st.stockTarget ? ' · visé ' + eur0(st.stockTarget) : ''}</div></div>
    <div class="kpi"><div class="label">Chiffre d'affaires</div><div class="value">${eur0(st.revenue)}</div><div class="sub">${st.salesCount} vente${st.salesCount > 1 ? 's' : ''} ce mois</div></div></div>`;
  if (st.toShip.length) {
    html += `<div class="section-title"><span>À expédier</span><a href="#/ventes?f=ship">Tout voir</a></div><div class="list">${st.toShip.slice(0, 5).map(saleRow).join('')}</div>`;
  }
  if (st.dormant) {
    html += `<a class="banner info" style="text-decoration:none;color:inherit" href="#/stock?f=old">${icon('box')}<div><b>${st.dormant} article${st.dormant > 1 ? 's' : ''} en stock depuis plus de 60 jours</b>Baisse de prix, autre plateforme ou lot : à toi de voir.</div></a>`;
  }
  const recent = S.db.sales.map(S.decorateSale).sort((a, b) => (b.sale_date || '').localeCompare(a.sale_date || '') || b.id - a.id).slice(0, 4);
  if (recent.length) html += `<div class="section-title"><span>Dernières ventes</span><a href="#/ventes">Tout voir</a></div><div class="list">${recent.map(saleRow).join('')}</div>`;
  if (empty) {
    html += `<div class="card"><h2>Bienvenue</h2><p class="muted" style="margin-top:0">Commence par un <b>achat</b>, ou récupère ton stock du PC : sur le PC, Import / Export, « Télécharger la sauvegarde », puis ici ⚙︎, « Importer une sauvegarde ».</p>
      <div class="actions"><a class="btn" href="#/reglages">Importer</a><button class="btn ghost" id="demo">Voir un exemple</button></div></div>`;
  }
  main.innerHTML = html;
  bindSaleRows(main);
  $$('[data-act]', main).forEach((b) => b.addEventListener('click', () => ({ buy: purchaseSheet, sell: () => saleSheet(), calc: () => { location.hash = '#/calcul'; } })[b.dataset.act]()));
  $('#demo', main)?.addEventListener('click', async () => { await S.loadDemo(); toast('Exemple chargé (effaçable dans ⚙︎)'); render(); });
}

// ----- Analyse photo (IA en ligne + règles de verdict du PC)
const VERDICT = {
  acheter: { label: 'ACHETER', emoji: '🟢', cls: 'ok' }, negocier: { label: 'NÉGOCIER', emoji: '🟠', cls: 'warn' }, passer: { label: 'PASSER', emoji: '🔴', cls: 'bad' },
};
const CONF = { haute: 'Confiance haute', moyenne: 'Confiance moyenne', faible: 'Confiance faible' };
const newAnalysis = () => ({ photos: [], price: '', source: 'brocante', sellPlatform: 'vinted', note: '', ai: null, low: '', avg: '', high: '', edited: false, busy: false, started: 0, error: '', cost: null, past: 0, sent: false, paste: false });
let an = newAnalysis();
let anAbort = null;

/** Réglages de l'IA : sur ce téléphone uniquement (stockage « meta », jamais dans les sauvegardes ni sur le PC). */
export function aiConfig() {
  const m = S.db.meta;
  const budget = Number(m.ai_budget);
  return { key: m.ai_key || '', model: AI.modelOf(m.ai_model), web: m.ai_web === true, budget: Number.isFinite(budget) && m.ai_budget !== undefined ? budget : AI.DEFAULT_BUDGET, usage: AI.usageOf(m.ai_usage) };
}
const eurc = (x) => (!x ? '0 €' : x < 0.995 ? x.toFixed(x < 0.1 ? 3 : 2).replace('.', ',') + ' €' : eur(x));
const dealRules = () => {
  const n = (k) => Number(String(S.setting(k) ?? '').replace(',', '.'));
  return { targetMargin: n('deal_min_margin') / 100, minProfit: n('deal_min_profit'), minRoi: n('deal_min_roi') / 100, maxDays: n('deal_max_days') };
};

/** Le verdict, recalculé à chaque changement (fonctionne hors ligne). */
function computeVerdict() {
  const ai = an.ai;
  const days = ai && ai.product.category ? AI.categoryDays(S.db.sales, S.db.items, ai.product.category) : null;
  const r = A.analyzeListing({
    price: amount(an.price), shipping: 0, protection: '', buyPlatform: an.source === 'vinted' ? 'vinted' : an.source,
    low: amount(an.low), avg: amount(an.avg), high: amount(an.high), sellFeeRule: S.feeRule(an.sellPlatform),
    packaging: S.setting('default_packaging'), liquidity: ai ? ai.liquidity : '', defects: ai ? ai.defects : [], redFlags: ai ? ai.redFlags : [],
    risk: ai ? ai.risk : '', rules: dealRules(), days,
  });
  const p = ai ? ai.product : {};
  return { ...r, ...A.narrative(r, { category: p.category, brand: p.brand, model: p.model, title: an.note }) };
}

const productName = (p) => [p.brand, p.model].filter(Boolean).join(' ') || p.category || '';

function photoInput() {
  let inp = document.getElementById('anPhotoInput');
  if (!inp) {
    // Champ fichier hors de la page : il survit au retour de l'appareil photo (la page peut être redessinée entre-temps).
    inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'anPhotoInput'; inp.hidden = true;
    document.body.appendChild(inp);
    inp.addEventListener('change', async () => {
      const files = [...inp.files].slice(0, AI.MAX_IMAGES - an.photos.length);
      inp.value = '';
      for (const f of files) {
        try { an.photos.push(await AI.shrinkPhoto(f)); } catch (e) { toast(e.message, false); }
      }
      if (current === 'analyse') render();
    });
  }
  return inp;
}
function pickPhoto(camera) {
  if (an.photos.length >= AI.MAX_IMAGES) return toast(`${AI.MAX_IMAGES} photos maximum`, false);
  const inp = photoInput();
  if (camera) inp.setAttribute('capture', 'environment'); else inp.removeAttribute('capture');
  inp.multiple = !camera;
  inp.click();
}

async function runAi() {
  const cfg = aiConfig();
  if (!cfg.key) { location.hash = '#/reglages'; return toast('Ajoute d\'abord ta clé API (Analyse photo)', false); }
  if (!navigator.onLine) return toast('Pas de réseau : saisis le prix de revente toi-même', false);
  if (!an.photos.length) return toast('Prends au moins une photo', false);
  if (cfg.budget > 0 && cfg.usage.eur >= cfg.budget) return toast(`Plafond du mois atteint (${eur(cfg.budget)}). Modifiable dans ⚙︎.`, false);
  const past = AI.pastSales(S.db.sales, S.db.items, an.note);
  an.busy = true; an.started = Date.now(); an.error = ''; anAbort = new AbortController();
  render();
  const tick = setInterval(() => { const t = $('#anTimer'); if (t) t.textContent = Math.round((Date.now() - an.started) / 1000) + ' s'; }, 1000);
  try {
    const out = await AI.analyze({ key: cfg.key, model: cfg.model, web: cfg.web, images: an.photos, price: amount(an.price), note: an.note,
      platform: S.PURCHASE_SOURCES[an.source], level: S.setting('seller_level'), past: past.text, signal: anAbort.signal });
    an.ai = out.result; an.cost = out.cost; an.past = past.count; an.model = out.model;
    an.low = out.result.low ?? ''; an.avg = out.result.avg ?? ''; an.high = out.result.high ?? ''; an.edited = false;
    await S.setMeta('ai_usage', AI.addUsage(S.db.meta.ai_usage, out.cost.eur));
  } catch (e) {
    if (e.cost) await S.setMeta('ai_usage', AI.addUsage(S.db.meta.ai_usage, e.cost.eur));
    an.error = e.code === 'abort' ? '' : e.message;
    if (e.code === 'abort') toast('Analyse annulée');
  } finally {
    clearInterval(tick); an.busy = false; anAbort = null;
    if (current === 'analyse') {
      render();
      // Le résultat arrive sous les photos : on l'amène à l'écran.
      if (an.ai && !an.error) requestAnimationFrame(() => $('.ident')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }
}

function verdictHtml(r) {
  if (!r.complete) return '';
  const v = VERDICT[r.verdict];
  const ai = an.ai;
  const soldWeb = ai ? ai.sources.filter((s) => s.kind === 'sold').length : 0;
  let basis;
  if (an.edited || !ai) basis = 'Prix de revente saisis par toi.';
  else {
    const parts = [];
    if (an.past) parts.push(`${an.past} de tes ventes proches`);
    if (soldWeb) parts.push(`${soldWeb} vente${soldWeb > 1 ? 's' : ''} trouvée${soldWeb > 1 ? 's' : ''} en ligne`);
    basis = ai.via === 'abonnement' ? 'Prix donnés par Claude : vois dans sa réponse s\'ils viennent de ventes réelles ou de ses connaissances.'
      : parts.length ? `Estimation IA appuyée sur ${parts.join(' et ')}.` : 'Estimation IA, sans vente réelle comparée : vérifie les « vendus » sur Vinted avant un gros achat.';
  }
  const row = (label, s) => (s ? `<tr><td>${label}</td><td>${eur(s.resale)}</td><td class="${cls(s.profit)}">${eur(s.profit)}</td><td>${pct(s.margin)}</td><td>${pct(s.roi)}</td></tr>` : '');
  return `<div class="vbox ${v.cls}">
      <div class="vtop"><span class="vlabel">${v.emoji} ${v.label}</span><span class="vscore">${String(r.score).replace('.', ',')}<small>/10</small></span></div>
      <p class="vreason">${esc(r.reason)}</p>
      <div class="stats"><div><span>Achat max</span><b class="pos">${eur(r.maxPrice)}</b></div><div><span>Bénéfice net</span><b class="${cls(r.realistic.profit)}">${eur(r.realistic.profit)}</b></div><div><span>Délai</span><b>${esc(r.days)}</b></div></div>
    </div>
    <p class="muted small" style="margin:-4px 2px 10px">Achat max = prix à payer au plus pour ≥ ${Math.round(r.rules.targetMargin * 100)} % de marge nette, ${r.rules.minProfit} € de bénéfice et ${Math.round(r.rules.minRoi * 100)} % de ROI. ${esc(basis)}</p>
    <div class="card"><table class="scen"><thead><tr><th></th><th>Revente</th><th>Bénéfice</th><th>Marge</th><th>ROI</th></tr></thead><tbody>
      ${row('Prudent', r.prudent)}${row('Réaliste', r.realistic)}${row('Haut', r.optimistic)}</tbody></table>
      <p class="muted small" style="margin:8px 0 0">Coût total : ${eur(r.invested)} investi${r.protection ? ` (dont protection acheteur ${eur(r.protection)}${r.protectionEstimated ? ', estimée' : ''})` : ''} + frais de vente. Score : ${r.breakdown.map((b) => `${esc(b.label)} ${String(b.pts).replace('.', ',')}/${b.max}`).join(' · ')}</p></div>
    ${r.message ? `<div class="card"><h2>Message de négociation</h2><p class="small" id="negoMsg" style="margin:0 0 10px">${esc(r.message)}</p><button class="btn sm" id="copyNego">Copier</button></div>` : ''}
    ${r.warnings.length || (ai && ai.warnings.length) ? `<div class="card"><h2>Points de vigilance</h2><ul class="small warnlist">${[...(ai ? ai.warnings : []), ...r.warnings].slice(0, 8).map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
    ${r.strengths.length || (ai && ai.strengths.length) ? `<details class="more"><summary>Points forts</summary><ul class="small">${[...(ai ? ai.strengths : []), ...r.strengths].slice(0, 6).map((w) => `<li>${esc(w)}</li>`).join('')}</ul></details>` : ''}
    <details class="more"><summary>Questions à poser au vendeur</summary><ul class="small">${[...new Set([...(ai ? ai.questions : []), ...r.questions])].slice(0, 6).map((w) => `<li>${esc(w)}</li>`).join('')}</ul></details>`;
}

/** Envoie photos + demande à l'app Claude par le menu Partager (texte aussi copié, au cas où Claude ne le reprend pas). */
async function sendToClaude() {
  if (!an.photos.length && !an.note.trim()) return toast('Prends au moins une photo', false);
  const fees = S.feeRule(an.sellPlatform);
  const past = AI.pastSales(S.db.sales, S.db.items, an.note);
  const text = CA.buildPrompt({ price: amount(an.price), place: (S.PURCHASE_SOURCES[an.source] || 'brocante').toLowerCase(), note: an.note,
    sellPlatform: S.PLATFORMS[an.sellPlatform], fees, packaging: S.setting('default_packaging'), rules: dealRules(), past: past.text, photos: an.photos.length });
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch {}
  const files = CA.photoFiles(an.photos);
  try {
    if (navigator.canShare && navigator.canShare({ files, text })) await navigator.share({ files, text });
    else if (navigator.share && !files.length) await navigator.share({ text });
    else { window.open('https://claude.ai/new', '_blank'); toast(copied ? 'Demande copiée : colle-la dans Claude avec tes photos' : 'Partage indisponible', copied); }
    an.sent = true;
  } catch (e) {
    if (e && e.name === 'AbortError') return; // menu Partager fermé sans choisir
    toast(copied ? 'Demande copiée : colle-la dans Claude' : 'Partage impossible', copied);
    an.sent = true;
  }
  if (current === 'analyse') render();
}

async function pasteFromClaude() {
  let txt = '';
  try { txt = await navigator.clipboard.readText(); } catch {}
  if (txt && readClaudeReply(txt, true)) return;
  an.paste = true; render();
  setTimeout(() => $('#pasteTxt')?.focus(), 100);
}

/** Lit la réponse de Claude (ligne « RESELLQ | … ») et remplit les prix de revente : le verdict se calcule ici. */
function readClaudeReply(txt, quiet = false) {
  const res = CA.parseReply(txt);
  if (!res) {
    if (!quiet) toast('Ligne « RESELLQ » introuvable : copie toute la réponse de Claude', false);
    return false;
  }
  an.ai = res; an.cost = null; an.past = 0; an.error = ''; an.paste = false;
  an.low = res.low ?? ''; an.avg = res.avg ?? ''; an.high = res.high ?? ''; an.edited = false;
  render();
  requestAnimationFrame(() => $('.ident')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  toast('Réponse de Claude lue');
  return true;
}

function analyse(main) {
  const cfg = aiConfig();
  const est = AI.estimate(cfg.model, { images: Math.max(1, an.photos.length), web: cfg.web, chars: an.note.length + 300 });
  const online = navigator.onLine;
  const r = computeVerdict();
  const ai = an.ai;
  let html = '';
  html += `<div class="photos">${an.photos.map((p, i) => `<div class="ph"><img src="${p}" alt="Photo ${i + 1}"><button class="icon-btn" data-rm="${i}" aria-label="Retirer la photo">${icon('close')}</button></div>`).join('')}
    ${an.photos.length < AI.MAX_IMAGES ? `<button class="ph add" id="anCam" type="button">${icon('camera')}<span>${an.photos.length ? 'Autre photo' : 'Prendre une photo'}</span></button>` : ''}</div>
    ${an.photos.length < AI.MAX_IMAGES ? `<p class="small" style="margin:-4px 2px 12px"><button class="linkbtn" id="anLib" type="button">Choisir dans mes photos</button> · ${AI.MAX_IMAGES} max : vue d'ensemble, étiquette, défaut</p>` : ''}
    <form id="anf" autocomplete="off">
    ${field('Prix demandé', money('price', an.price))}
    ${field('Acheté où ?', choices('source', S.PURCHASE_SOURCES, an.source))}
    <details class="more"${an.note || an.sellPlatform !== 'vinted' ? ' open' : ''}><summary>Note pour Claude, plateforme de revente</summary>
      ${field('Ce que tu sais (facultatif)', `<textarea name="note" rows="2" placeholder="Marque, taille, ça fonctionne, défaut vu…">${esc(an.note)}</textarea>`)}
      ${field('Revendre sur', seg('sellPlatform', S.PLATFORMS, an.sellPlatform))}</details>
    </form>`;
  if (an.busy) {
    html += `<div class="aibusy"><span class="spin"></span><div><b>Analyse en cours… <span id="anTimer">0 s</span></b><span class="muted small">Souvent 15 à 40 s${cfg.web ? ', plus avec la recherche web' : ''}.</span></div><button class="btn sm ghost" id="anStop">Annuler</button></div>`;
  } else {
    // Par défaut : l'app Claude et ton abonnement (aucun coût en plus). La clé API n'est qu'une option avancée.
    html += `<button class="btn block${an.sent ? '' : ' primary'}" id="anClaude" type="button">${icon('share')}${an.sent ? 'Renvoyer à Claude' : 'Envoyer à Claude'}</button>
      <p class="muted small" style="text-align:center;margin:8px 0 10px">${an.sent
        ? 'Dans Claude, garde le doigt sur sa réponse, <b>Copier</b>, puis reviens ici :'
        : 'Ouvre le menu Partager : choisis <b>Claude</b>. Ça passe par ton abonnement, sans coût en plus.'}</p>
      <button class="btn block${an.sent ? ' primary' : ''}" id="anPaste" type="button">${icon('download')}Coller la réponse de Claude</button>
      ${an.paste ? `<div id="pasteBox" style="margin-top:10px">${field('Colle ici la réponse de Claude', '<textarea id="pasteTxt" rows="4" placeholder="Garde le doigt ici, puis Coller"></textarea>')}<button class="btn sm primary" id="pasteGo" type="button">Lire la réponse</button></div>` : ''}
      ${cfg.key ? `<button class="btn block ghost" id="anGo" style="margin-top:10px" ${!online ? 'disabled' : ''}>${icon('spark')}Analyser avec ma clé API · ≈ ${eurc(est.eur)}</button>
      <p class="muted small" style="text-align:center;margin:6px 0 0">${esc(AI.MODELS[cfg.model].label.split(' ·')[0])}${cfg.web ? ' + web' : ''} · ce mois ${eurc(cfg.usage.eur)}${cfg.budget > 0 ? ' / ' + eur(cfg.budget) : ''}</p>` : ''}
      ${!online ? '<p class="small warn" style="margin:10px 2px 0">Hors ligne : Claude a besoin d\'internet. Tu peux saisir le prix de revente ci-dessous, le verdict se calcule sans réseau.</p>' : ''}
      <div style="height:14px"></div>`;
  }
  if (an.error) html += `<div class="banner">${icon('alert')}<div><b>L'analyse n'a pas abouti</b>${esc(an.error)}</div></div>`;
  if (ai) {
    const p = ai.product;
    const details = [p.reference, p.size, p.color, p.year].filter(Boolean).join(' · ');
    html += `<div class="card ident"><div class="muted small">${ai.via === 'abonnement' ? 'Réponse de Claude (ton abonnement)' : 'Identifié par l\'IA'} <span class="pill ${ai.confidence === 'haute' ? 'ok' : ai.confidence === 'moyenne' ? 'info' : 'warn'}">${CONF[ai.confidence]}</span></div>
      <div class="pname">${esc(productName(p) || 'Objet non identifié')}</div>${details ? `<div class="muted small">${esc(details)}</div>` : ''}
      ${ai.observations ? `<p class="small" style="margin:8px 0 0">${esc(ai.observations)}</p>` : ''}
      ${an.cost ? `<p class="muted small" style="margin:8px 0 0">Coût de cette analyse : ${eurc(an.cost.eur)}${an.cost.searches ? `, ${an.cost.searches} recherche${an.cost.searches > 1 ? 's' : ''} web` : ''}.</p>` : ''}</div>`;
  }
  // Le verdict d'abord (lisible d'un coup d'œil), puis les prix de revente, modifiables : le verdict se recalcule sur le téléphone.
  html += `<div id="anRes">${verdictHtml(r)}</div>
    <div class="section-title"><span>Prix de revente ${ai && !an.edited ? `<span class="pill info">${ai.via === 'abonnement' ? 'Claude' : 'estimation IA'}</span>` : ''}</span>${ai && ai.bonus ? `<span class="muted small" style="text-transform:none;letter-spacing:0;font-weight:400;white-space:nowrap">${esc(ai.level)} +${Math.round(ai.bonus * 100)} %</span>` : ''}</div>
    <form id="anp" autocomplete="off"><div class="grid3">${field('Vente rapide', money('low', an.low))}${field('Moyen', money('avg', an.avg))}${field('Patient', money('high', an.high))}</div></form>
    <p class="muted small" style="margin:-4px 2px 12px">${ai ? 'Corrige-les si tu connais la cote : le verdict se recalcule.' : 'Remplis par l\'IA, ou à saisir toi-même si tu connais la cote (marche hors ligne).'}</p>`;
  if (r.complete || ai) {
    html += `<div class="actions" style="margin-top:6px"><button class="btn ghost" id="anNew">Nouvelle analyse</button><button class="btn primary" id="anBuy">${icon('cart')}Je l'achète</button></div>`;
  }
  main.innerHTML = html;

  $('#anCam', main)?.addEventListener('click', () => pickPhoto(true));
  $('#anLib', main)?.addEventListener('click', () => pickPhoto(false));
  $$('[data-rm]', main).forEach((b) => b.addEventListener('click', () => { an.photos.splice(+b.dataset.rm, 1); render(); }));
  const f = $('#anf', main);
  const refresh = () => {
    const nr = computeVerdict();
    $('#anRes', main).innerHTML = verdictHtml(nr);
    bindResult();
  };
  f.addEventListener('input', () => { const d = formData(f); an.price = d.price; an.note = d.note ?? an.note; refresh(); });
  bindSegs(f, (n, v) => { an[n] = v; refresh(); });
  const fp = $('#anp', main);
  fp.addEventListener('input', () => { const d = formData(fp); an.low = d.low; an.avg = d.avg; an.high = d.high; an.edited = true; refresh(); });
  const bindResult = () => {
    $('#copyNego', main)?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('#negoMsg', main).textContent); toast('Message copié'); } catch { toast('Copie impossible : sélectionne le texte', false); }
    });
  };
  bindResult();
  $('#anGo', main)?.addEventListener('click', runAi);
  $('#anClaude', main)?.addEventListener('click', sendToClaude);
  $('#anPaste', main)?.addEventListener('click', pasteFromClaude);
  $('#pasteGo', main)?.addEventListener('click', () => readClaudeReply($('#pasteTxt', main).value));
  $('#anStop', main)?.addEventListener('click', () => anAbort && anAbort.abort());
  $('#anNew', main)?.addEventListener('click', () => { an = { ...newAnalysis(), source: an.source, sellPlatform: an.sellPlatform }; render(); });
  $('#anBuy', main)?.addEventListener('click', () => {
    const p = an.ai ? an.ai.product : {};
    purchaseSheet({ name: productName(p) || (an.note || '').split('\n')[0].slice(0, 80), price: amount(an.price), target_price: amount(an.avg),
      min_price: amount(an.low), brand: p.brand, category: p.category, source: an.source });
  });
}

// ----- Stock
const STOCK_FILTERS = {
  all: ['Tous', () => true], prep: ['À préparer', (i) => ['a_preparer', 'pret'].includes(i.status)], sale: ['En vente', (i) => ['en_vente', 'reserve'].includes(i.status)],
  old: ['+ 60 jours', (i) => i.age_days >= 60], ret: ['Retours', (i) => i.status === 'retour'], sold: ['Vendus', (i) => !i.in_stock],
};
let stockQuery = '';
function stock(main) {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const f = STOCK_FILTERS[params.get('f')] ? params.get('f') : 'all';
  const all = S.db.items.map(S.decorateItem);
  const base = (k) => all.filter((i) => (k === 'sold' ? true : i.in_stock)).filter(STOCK_FILTERS[k][1]);
  main.innerHTML = `<div class="search">${icon('search')}<input id="q" type="search" placeholder="Rechercher (nom, marque, SKU…)" value="${esc(stockQuery)}" autocomplete="off"></div>
    <div class="chips">${Object.entries(STOCK_FILTERS).map(([k, [lab]]) => `<a class="chip ${k === f ? 'on' : ''}" href="#/stock?f=${k}" style="text-decoration:none">${lab}<span class="n">${base(k).length}</span></a>`).join('')}</div>
    <div id="list"></div>`;
  const draw = () => {
    const q = stockQuery.trim().toLowerCase();
    const rows = base(f).filter((i) => !q || [i.name, i.brand, i.category, i.sku, i.model, i.location].some((v) => (v || '').toLowerCase().includes(q)))
      .sort((a, b) => (f === 'sold' ? (b.updated_at || '').localeCompare(a.updated_at || '') : (b.age_days ?? 0) - (a.age_days ?? 0)));
    const sv = rows.reduce((x, i) => x + (i.in_stock ? i.total_cost : 0), 0);
    $('#list', main).innerHTML = rows.length
      ? `<div class="list">${rows.map((i) => `<button class="row" data-item="${i.id}"><div class="main"><div class="title">${esc(i.name)}</div>
          <div class="meta">${itemStatusPill(i.status)}${i.active_platforms.map((p) => `<span class="dot ${p}"></span>`).join('')}${i.age_days !== null ? `<span class="${i.age_days >= 60 ? 'warn' : ''}">${i.age_days} j</span>` : ''}${i.brand ? `<span>· ${esc(i.brand)}</span>` : ''}</div></div>
          <div class="right"><div class="amount">${i.target_price ? eur(i.target_price) : '–'}</div><div class="sub">coût ${eur(i.total_cost)}</div></div></button>`).join('')}</div>
         ${f !== 'sold' ? `<p class="muted small" style="text-align:center">${rows.length} article${rows.length > 1 ? 's' : ''} · ${eur(sv)} investis</p>` : ''}`
      : `<div class="list"><div class="empty"><b>${q ? 'Aucun résultat' : 'Rien ici'}</b>${q ? 'Essaie un autre mot.' : 'Ajoute un achat avec le bouton +.'}</div></div>`;
  };
  draw();
  $('#q', main).addEventListener('input', (e) => { stockQuery = e.target.value; draw(); });
  $('#list', main).addEventListener('click', (e) => { const b = e.target.closest('[data-item]'); if (b) itemSheet(+b.dataset.item); });
}

// ----- Ventes
const SALE_FILTERS = {
  all: ['Toutes', () => true], ship: ['À expédier', (s) => s.delivery_status === 'a_expedier' && s.status !== 'annulee'],
  pay: ['Paiement en attente', (s) => s.payment_status === 'en_attente' && s.status !== 'annulee'], done: ['Finalisées', (s) => s.finalized],
};
function saleRow(s) {
  return `<button class="row" data-sale="${s.id}"><div class="main"><div class="title">${esc(s.item_name || 'Article supprimé')}</div>
    <div class="meta">${platformDot(s.platform)}<span>· ${dateFr(s.sale_date)}</span>${salePills(s)}</div></div>
    <div class="right"><div class="amount">${eur(s.sale_price)}</div><div class="sub ${cls(s.profit)}">${signed(s.profit)}</div></div></button>`;
}
function bindSaleRows(root) { root.addEventListener('click', (e) => { const b = e.target.closest('[data-sale]'); if (b) saleEditSheet(+b.dataset.sale); }); }
function ventes(main) {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const f = SALE_FILTERS[params.get('f')] ? params.get('f') : 'all';
  const all = S.db.sales.map(S.decorateSale).sort((a, b) => (b.sale_date || '').localeCompare(a.sale_date || '') || b.id - a.id);
  const rows = all.filter(SALE_FILTERS[f][1]);
  const groups = {};
  for (const s of rows) (groups[(s.sale_date || '').slice(0, 7)] ||= []).push(s);
  const monthName = (m) => new Date(m + '-15').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  main.innerHTML = `<div class="chips">${Object.entries(SALE_FILTERS).map(([k, [lab, fn]]) => `<a class="chip ${k === f ? 'on' : ''}" href="#/ventes?f=${k}" style="text-decoration:none">${lab}<span class="n">${all.filter(fn).length}</span></a>`).join('')}</div>
    ${rows.length ? Object.entries(groups).map(([m, list]) => {
      const p = calc.round2(list.reduce((x, s) => x + s.profit, 0));
      return `<div class="month"><span style="text-transform:capitalize">${monthName(m)}</span><span class="${cls(p)}">${signed(p)}</span></div><div class="list">${list.map(saleRow).join('')}</div>`;
    }).join('') : `<div class="list"><div class="empty"><b>Aucune vente</b>Enregistre une vente avec le bouton +.</div></div>`}`;
  bindSaleRows(main);
}

// ----- Calculateur
let calcState = { buy: '', sell: '', platform: 'vinted', shipping: '', repair: '', other: '', fees: '' };
function calcul(main) {
  const c = S.criteria();
  main.innerHTML = `<form id="cf" autocomplete="off">
    <div class="grid2">${field('Prix d\'achat', money('buy', calcState.buy))}${field('Revente envisagée', money('sell', calcState.sell))}</div>
    ${field('Plateforme', seg('platform', S.PLATFORMS, calcState.platform))}
    <div id="res"></div>
    <details class="more"${calcState.shipping || calcState.repair || calcState.other || calcState.fees ? ' open' : ''}><summary>Frais et coûts en plus</summary>
      <div class="grid2">${field('Livraison à ta charge', money('shipping', calcState.shipping))}${field('Réparation / nettoyage', money('repair', calcState.repair))}
      ${field('Autres coûts', money('other', calcState.other))}${field('Frais plateforme', money('fees', calcState.fees, 'auto'))}</div></details>
    <p class="muted small">Tes critères : marge ≥ ${esc(c.minMargin)} %, ROI ≥ ${esc(c.minRoi)} %, bénéfice ≥ ${esc(c.minProfit)} € (modifiables dans ⚙︎).</p>
    <div class="actions"><button type="button" class="btn ghost" id="reset">Effacer</button><button type="button" class="btn primary" id="toBuy">${icon('cart')}Je l'achète</button></div></form>`;
  const form = $('#cf', main);
  const update = () => {
    const d = formData(form);
    calcState = { ...calcState, ...d };
    const r = calc.evaluateDeal({ buy: amount(d.buy), sell: amount(d.sell), fees: d.fees === '' ? null : amount(d.fees), feeRule: S.feeRule(d.platform),
      shipping: amount(d.shipping), repair: amount(d.repair), other: amount(d.other) }, c);
    const has = amount(d.sell) > 0;
    const verdict = !has ? '' : r.ok ? '<span class="pill ok">Bonne affaire</span>' : r.profit > 0 ? '<span class="pill warn">À négocier</span>' : '<span class="pill bad">À éviter</span>';
    $('#res', main).innerHTML = `<div class="result"><div class="verdict"><div><div class="muted small">Bénéfice net</div><div class="profit ${has ? cls(r.profit) : ''}">${has ? eur(r.profit) : '–'}</div></div>${verdict}</div>
      <div class="stats"><div><span>Marge</span><b>${has ? pct(r.margin) : '–'}</b></div><div><span>ROI</span><b>${has ? pct(r.roi) : '–'}</b></div><div><span>Risque</span><b style="text-transform:capitalize">${has ? r.risk : '–'}</b></div></div>
      ${has ? `<div style="margin-top:12px"><div class="kv"><span>Prix d'achat maximum</span><span class="pos">${eur(r.maxBuy)}</span></div><div class="kv"><span>Revente minimum</span><span>${r.minSell === null ? '–' : eur(r.minSell)}</span></div>${r.fees ? `<div class="kv"><span>Frais plateforme</span><span>${eur(r.fees)}</span></div>` : ''}</div>` : ''}
      ${has && r.warnings.length ? `<ul>${r.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}</div>`;
  };
  form.addEventListener('input', update);
  bindSegs(form, update);
  update();
  $('#reset', main).addEventListener('click', () => { calcState = { buy: '', sell: '', platform: calcState.platform, shipping: '', repair: '', other: '', fees: '' }; render(); });
  $('#toBuy', main).addEventListener('click', () => purchaseSheet({ price: amount(calcState.buy), target_price: amount(calcState.sell) }));
}

// ----- Sauvegarde et réglages
function reglages(main) {
  const bs = backupState();
  const p = S.pending();
  const st = S.db.settings;
  const fee = (k) => S.feeRule(k);
  main.innerHTML = `
    <div class="section-title" style="margin-top:4px"><span>Sauvegarde</span></div>
    <div class="card">
      <div class="kv"><span>Dernière sauvegarde</span><span class="${bs.stale ? 'warn' : ''}">${ago(bs.last)}</span></div>
      <div class="kv"><span>Nouveautés à envoyer au PC</span><span>${p.items.length} article${p.items.length > 1 ? 's' : ''}, ${p.sales.length} vente${p.sales.length > 1 ? 's' : ''}</span></div>
      <div style="display:grid;gap:10px;margin-top:14px">
        <button class="btn primary block" id="sendNew">${icon('share')}Envoyer les nouveautés au PC</button>
        <button class="btn block" id="full">${icon('download')}Sauvegarde complète (JSON)</button>
        <button class="btn block" id="imp">${icon('sync')}Importer une sauvegarde</button>
      </div>
      ${p.changed ? `<p class="small warn" style="margin:12px 0 0">${p.changed} article(s) ou vente(s) déjà connus du PC ont été modifiés ici. Ces modifications ne partent pas dans les nouveautés : refais-les sur le PC, ou restaure la sauvegarde complète sur le PC.</p>` : ''}
      <details class="more" style="margin-bottom:0"><summary>Comment synchroniser avec le PC ?</summary>
        <ol class="steps small">
          <li><b>Du téléphone vers le PC</b> : « Envoyer les nouveautés », enregistre les fichiers (iCloud Drive, mail…), puis sur le PC : Import / Export, importe <b>Articles</b> puis <b>Ventes</b>. Les doublons sont détectés.</li>
          <li><b>Du PC vers le téléphone</b> : sur le PC, Import / Export, « Télécharger la sauvegarde ». Ouvre le fichier sur l'iPhone, puis « Importer une sauvegarde ». Fais-le juste après l'étape 1.</li>
          <li><b>Si tu ne travailles que sur le téléphone</b> : « Sauvegarde complète » donne un fichier que le PC sait restaurer (Import / Export, « Restaurer »). Attention : il remplace tout sur le PC.</li>
        </ol></details>
    </div>
    <div class="card">${field('Me rappeler de sauvegarder', `<select id="rem">${[3, 7, 14, 30].map((d) => `<option value="${d}" ${d === bs.every ? 'selected' : ''}>tous les ${d} jours</option>`).join('')}</select>`)}
      <p class="muted small" id="persist" style="margin:0"></p></div>

    <div class="section-title" id="ia"><span>Analyse photo</span></div>
    <div class="card" id="aiCard">${aiSettingsHtml()}</div>

    <form id="sf" autocomplete="off">
    <div class="section-title"><span>Objectif</span></div>
    <div class="card">
      <div class="grid2">${field('Objectif de bénéfice', money('goal_amount', st.goal_amount))}${field('Période', `<select name="goal_period"><option value="month" ${st.goal_period !== 'since' ? 'selected' : ''}>Mois en cours</option><option value="since" ${st.goal_period === 'since' ? 'selected' : ''}>Depuis une date</option></select>`)}</div>
      ${field('Date de début (si « depuis une date »)', `<input type="date" name="goal_start" value="${esc(st.goal_start || '')}">`)}
    </div>
    <div class="section-title"><span>Critères d'achat</span></div>
    <div class="card"><div class="grid2">${field('Marge minimum (%)', `<input name="min_margin" inputmode="decimal" value="${esc(st.min_margin)}">`)}${field('ROI minimum (%)', `<input name="min_roi" inputmode="decimal" value="${esc(st.min_roi)}">`)}</div>
      <div class="grid2">${field('Bénéfice minimum', money('min_profit', st.min_profit))}${field('Emballage par vente', money('default_packaging', st.default_packaging))}</div></div>
    <div class="section-title"><span>Verdict de l'analyse photo</span></div>
    <div class="card"><div class="grid2">${field('Marge nette visée (%)', `<input name="deal_min_margin" inputmode="decimal" value="${esc(S.setting('deal_min_margin'))}">`)}${field('Bénéfice minimum', money('deal_min_profit', S.setting('deal_min_profit')))}</div>
      <div class="grid2">${field('ROI minimum (%)', `<input name="deal_min_roi" inputmode="decimal" value="${esc(S.setting('deal_min_roi'))}">`)}${field('Délai de vente max (jours)', `<input name="deal_max_days" inputmode="numeric" value="${esc(S.setting('deal_max_days'))}">`)}</div>
      ${field('Tes annonces', seg('seller_level', { standard: 'Standard', soigne: 'Soignées +10 %', premium: 'Premium +20 %' }, S.setting('seller_level') in AI.SELLER_LEVELS ? S.setting('seller_level') : 'soigne'))}
      <p class="muted small" style="margin:0">Mêmes règles que l'Analyste du PC (réglages partagés par les sauvegardes). « Tes annonces » ajuste les prix estimés par l'IA à la qualité de tes annonces.</p></div>
    <div class="section-title"><span>Frais vendeur par plateforme</span></div>
    <div class="card">${['vinted', 'leboncoin', 'ebay', 'autre'].map((k) => `<div class="grid2">${field(`${S.PLATFORMS[k]} · % du prix`, `<input name="${k}_pct" inputmode="decimal" value="${esc(fee(k).pct)}">`)}${field('Fixe', money(k + '_fixed', fee(k).fixed))}</div>`).join('')}
      <p class="muted small" style="margin:0">Servent à pré-remplir les ventes et le calculateur. Corrige-les avec les montants réels.</p></div>
    <button class="btn primary block" type="submit">Enregistrer les réglages</button>
    </form>

    <div class="section-title"><span>Apparence</span></div>
    <div class="card">${seg('theme', { dark: 'Sombre', light: 'Clair', auto: 'Auto' }, localStorage.getItem('theme') || 'dark')}</div>

    <div class="section-title"><span>Données</span></div>
    <div class="card">
      <div class="kv"><span>Articles</span><span>${S.db.items.length}</span></div><div class="kv"><span>Ventes</span><span>${S.db.sales.length}</span></div>
      <p class="muted small">Tout est enregistré uniquement sur ce téléphone. Aucun compte, aucun mot de passe, aucune connexion aux plateformes.</p>
      ${S.db.items.some((i) => i._demo) ? '<button class="btn block" id="clearDemo" style="margin-bottom:10px">Retirer l\'exemple</button>' : ''}
      <button class="btn danger block" id="wipe">Effacer toutes les données du téléphone</button>
    </div>
    <p class="muted small" style="text-align:center">ResellQ mobile ${VERSION}</p>`;

  $('#sendNew', main).addEventListener('click', exportPending);
  $('#full', main).addEventListener('click', exportFull);
  $('#imp', main).addEventListener('click', importBackup);
  $('#rem', main).addEventListener('change', async (e) => { await S.setMeta('reminder_days', Number(e.target.value)); toast('Rappel enregistré'); });
  (async () => {
    const el = $('#persist', main); if (!el || !navigator.storage) return;
    let ok = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    if (!ok && navigator.storage.persist) ok = await navigator.storage.persist().catch(() => false);
    el.textContent = ok ? 'Stockage protégé : Safari ne doit pas effacer ces données automatiquement. Sauvegarde quand même de temps en temps.'
      : (isStandalone() ? 'Garde l\'habitude de sauvegarder : Safari peut effacer les données d\'une app restée longtemps sans être ouverte.'
        : 'Installe l\'app sur l\'écran d\'accueil (Partager, « Sur l\'écran d\'accueil ») : ses données y sont mieux protégées.');
  })();
  const sf = $('#sf', main);
  sf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = formData(sf);
    const out = { goal_amount: amount(d.goal_amount) ?? 1000, goal_period: d.goal_period, goal_start: d.goal_start || '',
      min_margin: amount(d.min_margin) ?? 0, min_roi: amount(d.min_roi) ?? 0, min_profit: amount(d.min_profit) ?? 0, default_packaging: amount(d.default_packaging) ?? 0 };
    const pos = (v, d) => { const x = amount(v); return x === null || x < 0 ? d : x; };
    Object.assign(out, { deal_min_margin: pos(d.deal_min_margin, 30), deal_min_profit: pos(d.deal_min_profit, 15), deal_min_roi: pos(d.deal_min_roi, 25),
      deal_max_days: Math.max(1, pos(d.deal_max_days, 30)), seller_level: d.seller_level in AI.SELLER_LEVELS ? d.seller_level : 'soigne' });
    for (const k of ['vinted', 'leboncoin', 'ebay', 'autre']) out['fees_' + k] = JSON.stringify({ pct: amount(d[k + '_pct']) || 0, fixed: amount(d[k + '_fixed']) || 0 });
    await S.saveSettings(out); toast('Réglages enregistrés');
  });
  bindSegs(sf);
  bindAiSettings(main);
  bindSegs(main.querySelector('[data-seg="theme"]').parentElement, (n, v) => { try { localStorage.setItem('theme', v); } catch {} applyTheme(); });
  $('#clearDemo', main)?.addEventListener('click', async () => {
    const keep = (r) => !r._demo;
    const data = S.backup();
    for (const t of ['purchases', 'items', 'sales', 'listings']) data[t] = S.db[t].filter(keep).map((r) => ({ ...r }));
    const meta = { ...S.db.meta };
    await S.restore(data); await S.setMeta('last_backup', meta.last_backup || 0); toast('Exemple retiré'); render();
  });
  $('#wipe', main).addEventListener('click', async () => {
    if (!confirm('Effacer TOUTES les données de ResellQ sur ce téléphone ? Les données du PC ne sont pas touchées.')) return;
    await S.clearAll(); await S.setMeta('last_backup', 0); toast('Données effacées'); location.hash = '#/';
  });
}

function aiSettingsHtml() {
  const cfg = aiConfig();
  const intro = `<p class="small" style="margin:0 0 12px">L'analyse photo passe par <b>l'app Claude et ton abonnement</b> : bouton « Envoyer à Claude », puis « Coller la réponse de Claude ». Aucun réglage, aucun coût en plus.</p>`;
  if (!cfg.key) return intro + `<details class="more" style="margin-bottom:0"><summary>Option avancée : clé API (payante, facturée à part)</summary>${aiKeyHtml(cfg)}</details>`;
  return intro + `<p class="muted small" style="margin:0 0 8px">Option avancée active : clé API Anthropic (facturée à part de ton abonnement).</p>` + aiKeyHtml(cfg);
}

function aiKeyHtml(cfg) {
  const keyPart = cfg.key
    ? `<div class="kv"><span>Clé API</span><span>${esc(AI.maskKey(cfg.key))}</span></div>
       <div class="actions" style="margin:10px 0 12px"><button class="btn sm" id="aiTest" type="button">Tester la clé</button><button class="btn sm danger" id="aiDel" type="button">Supprimer la clé</button></div>`
    : `${field('Clé API Anthropic', '<input id="aiKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…">')}
       <button class="btn primary block" id="aiSave" type="button" style="margin-bottom:12px">Enregistrer la clé</button>
       <details class="more"><summary>Comment obtenir une clé ?</summary><ol class="steps small">
         <li>Sur le PC, va sur <b>console.anthropic.com</b> et crée un compte (ou connecte-toi).</li>
         <li><b>Billing</b> : ajoute quelques euros de crédit (5 € suffisent pour des dizaines d'analyses). Tu peux y fixer une limite de dépense.</li>
         <li><b>API Keys</b>, « Create Key » : copie la clé (elle commence par sk-ant-).</li>
         <li>Envoie-la sur ton iPhone (Notes ou mail à toi-même), colle-la ici, puis efface le message.</li></ol></details>`;
  return `${keyPart}
    ${field('Modèle', `<select id="aiModel">${Object.entries(AI.MODELS).map(([id, m]) => `<option value="${id}" ${id === cfg.model ? 'selected' : ''}>${esc(m.label)} · ≈ ${eurc(AI.estimate(id, { web: cfg.web }).eur)}</option>`).join('')}</select>`)}
    <label class="check"><input type="checkbox" id="aiWeb" ${cfg.web ? 'checked' : ''}><span><b>Recherche web des prix vendus</b><small>Plus fiable sur les prix, mais plus lent (1 min et plus) et ≈ ${eurc(AI.estimate(cfg.model, { web: true }).eur)} par analyse.</small></span></label>
    <div class="grid2">${field('Plafond par mois', money('ai_budget', cfg.budget, '0 = sans plafond').replace('name="ai_budget"', 'id="aiBudget" name="ai_budget"'))}${field('Dépensé ce mois', `<div class="spent"><b>${esc(eurc(cfg.usage.eur))}</b> <span class="muted small">${cfg.usage.n} analyse${cfg.usage.n > 1 ? 's' : ''}</span></div>`)}</div>
    <p class="muted small" style="margin:0">Ta clé reste uniquement sur ce téléphone : elle n'est ni dans les sauvegardes, ni envoyée au PC, ni sur GitHub. Les photos et ta note partent chez Anthropic seulement quand tu touches « Analyser ». Coûts estimés (tarifs publics, 1 $ ≈ 0,92 €) : ton relevé réel est sur console.anthropic.com.</p>`;
}

function bindAiSettings(main) {
  const card = $('#aiCard', main);
  const redraw = () => { card.innerHTML = aiSettingsHtml(); bindAiSettings(main); };
  $('#aiSave', card)?.addEventListener('click', async () => {
    const k = $('#aiKey', card).value.trim();
    if (!AI.KEY_RE.test(k)) return toast('Clé invalide : elle commence par « sk-ant- »', false);
    await S.setMeta('ai_key', k); toast('Clé enregistrée sur ce téléphone'); redraw();
  });
  $('#aiDel', card)?.addEventListener('click', async () => {
    if (!confirm('Supprimer la clé API de ce téléphone ?')) return;
    await S.setMeta('ai_key', ''); toast('Clé supprimée'); redraw();
  });
  $('#aiTest', card)?.addEventListener('click', async (e) => {
    if (!navigator.onLine) return toast('Pas de réseau', false);
    e.target.disabled = true; e.target.textContent = 'Test…';
    const r = await AI.testKey(aiConfig().key, aiConfig().model);
    toast(r.ok ? 'Clé valide' : r.error, r.ok); e.target.disabled = false; e.target.textContent = 'Tester la clé';
  });
  $('#aiModel', card).addEventListener('change', async (e) => { await S.setMeta('ai_model', e.target.value); toast('Modèle enregistré'); redraw(); });
  $('#aiWeb', card).addEventListener('change', async (e) => { await S.setMeta('ai_web', e.target.checked); redraw(); });
  $('#aiBudget', card).addEventListener('change', async (e) => { const v = amount(e.target.value); await S.setMeta('ai_budget', v === null || v < 0 ? AI.DEFAULT_BUDGET : v); toast('Plafond enregistré'); });
}

export function applyTheme() {
  let t = 'dark'; try { t = localStorage.getItem('theme') || 'dark'; } catch {}
  const light = t === 'light' || (t === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  $('meta[name="theme-color"]').setAttribute('content', light ? '#f4f6f9' : '#101827');
}

// ---------------------------------------------------------------- Feuilles : bouton +
export function plusSheet() {
  const { el, close } = sheet('Ajouter', `
    <button class="menu-btn" data-a="buy"><span class="ic">${icon('cart')}</span><span><b>Achat</b><small>Un article ou un lot que tu viens d'acheter</small></span></button>
    <button class="menu-btn" data-a="sell"><span class="ic">${icon('tag')}</span><span><b>Vente</b><small>Un article de ton stock vient d'être vendu</small></span></button>
    <button class="menu-btn" data-a="scan"><span class="ic">${icon('camera')}</span><span><b>Analyser en photo</b><small>Brocante : photo, prix demandé, verdict ACHETER / NÉGOCIER / PASSER</small></span></button>
    <button class="menu-btn" data-a="calc"><span class="ic">${icon('calc')}</span><span><b>Calculer une affaire</b><small>Avant d'acheter : bénéfice, marge, prix max</small></span></button>`);
  $$('[data-a]', el).forEach((b) => b.addEventListener('click', () => {
    close();
    setTimeout(() => ({ buy: () => purchaseSheet(), sell: () => saleSheet(), scan: () => { location.hash = '#/analyse'; }, calc: () => { location.hash = '#/calcul'; } })[b.dataset.a](), 180);
  }));
}

// ----- Achat rapide
function purchaseSheet(pre = {}) {
  const { el, close } = sheet('Nouvel achat', `<form id="pf" autocomplete="off">
    ${field('Article *', text('name', pre.name ?? '', 'Ex. Veste Levi\'s, lot de jeux DS…', 'required enterkeyhint="next"'))}
    <div class="grid2">${field('Prix payé *', money('price', pre.price ?? ''))}${field('Frais (port, trajet)', money('fees'))}</div>
    ${field('Acheté où ?', choices('source', S.PURCHASE_SOURCES, pre.source || 'brocante'))}
    <div class="grid2">${field('Revente visée', money('target_price', pre.target_price ?? ''))}${field('Nombre d\'articles', '<input name="qty" type="number" inputmode="numeric" min="1" max="50" value="1">')}</div>
    <details class="more"${pre.brand || pre.category ? ' open' : ''}><summary>Plus de détails</summary>
      <div class="grid2">${field('Catégorie', text('category', pre.category ?? '', 'Vêtements…', 'list="dl-cat"'))}${field('Marque', text('brand', pre.brand ?? '', '', 'list="dl-brand"'))}</div>
      <div class="grid2">${field('Prix minimum', money('min_price', pre.min_price ?? ''))}${field('Date', `<input type="date" name="date" value="${S.today()}">`)}</div>
      <div class="grid2">${field('État', `<select name="condition"><option value="">–</option>${['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant', 'Pour pièces'].map((v) => `<option>${v}</option>`).join('')}</select>`)}${field('Emplacement', text('location', '', 'Carton A…'))}</div>
      ${field('Notes', '<textarea name="notes" rows="2"></textarea>')}
    </details>
    <p class="muted small" id="lotHint"></p>
    <button class="btn primary block" type="submit">Ajouter au stock</button></form>
    ${datalist('dl-cat', categories())}${datalist('dl-brand', brands())}`);
  const form = $('#pf', el);
  bindSegs(form);
  const hint = () => {
    const d = formData(form); const q = parseInt(d.qty, 10) || 1; const tot = (amount(d.price) || 0) + (amount(d.fees) || 0);
    $('#lotHint', el).textContent = q > 1 ? `${q} articles créés, ${eur(tot / q)} de coût chacun (réparti à parts égales).` : '';
  };
  form.addEventListener('input', hint);
  setTimeout(() => $('[name="name"]', form).focus(), 300);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = formData(form);
    if (!d.name.trim()) return toast('Indique ce que tu as acheté', false);
    if (amount(d.price) === null) return toast('Indique le prix payé', false);
    const items = await S.quickPurchase({ ...d, name: d.name.trim(), price: amount(d.price), fees: amount(d.fees) || 0,
      target_price: amount(d.target_price), min_price: amount(d.min_price) });
    close(); toast(items.length > 1 ? `${items.length} articles ajoutés` : 'Ajouté au stock');
    if (current === 'analyse') { an = { ...newAnalysis(), source: an.source, sellPlatform: an.sellPlatform }; location.hash = '#/stock'; }
    else if (current === 'calcul') location.hash = '#/stock'; else render();
  });
}

// ----- Fiche article
function itemSheet(id) {
  const it = S.decorateItem(S.item(id));
  const sales = S.db.sales.filter((s) => s.item_id === id).map(S.decorateSale);
  const ls = S.db.listings.filter((l) => l.item_id === id);
  const { el, close } = sheet(it.name, `
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${itemStatusPill(it.status)}<span class="pill">${esc(it.sku || '')}</span>${it.age_days !== null ? `<span class="pill ${it.age_days >= 60 ? 'warn' : ''}">${it.age_days} jours</span>` : ''}</div>
    <div class="card">
      <div class="kv"><span>Coût total</span><span>${eur(it.total_cost)}</span></div>
      <div class="kv"><span>Revente visée</span><span>${it.target_price ? eur(it.target_price) : '–'}</span></div>
      ${it.target_price ? `<div class="kv"><span>Bénéfice potentiel (avant frais)</span><span class="${cls(it.target_price - it.total_cost)}">${signed(calc.round2(it.target_price - it.total_cost))}</span></div>` : ''}
      ${it.min_price ? `<div class="kv"><span>Prix minimum</span><span>${eur(it.min_price)}</span></div>` : ''}
      ${it.purchase_date ? `<div class="kv"><span>Acheté le</span><span>${new Date(it.purchase_date + 'T12:00').toLocaleDateString('fr-FR')}</span></div>` : ''}
      ${[['Catégorie', it.category], ['Marque', it.brand], ['État', it.condition], ['Emplacement', it.location]].filter((x) => x[1]).map(([k, v]) => `<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>`).join('')}
    </div>
    ${it.notes ? `<p class="muted small">${esc(it.notes)}</p>` : ''}
    ${ls.length ? `<div class="section-title" style="margin-top:4px"><span>Annonces</span></div><div class="list">${ls.map((l) => `<div class="row"><div class="main"><div class="title">${platformDot(l.platform)}</div><div class="meta">${esc({ active: 'Active', pause: 'En pause', vendue: 'Vendue', brouillon: 'Brouillon', expiree: 'Expirée', supprimee: 'Supprimée' }[l.status] || l.status)}${l.price ? ' · ' + eur(l.price) : ''}</div></div>${l.url ? `<a class="btn sm" href="${esc(l.url)}" target="_blank" rel="noopener">Ouvrir</a>` : ''}</div>`).join('')}</div>` : ''}
    ${sales.length ? `<div class="section-title" style="margin-top:4px"><span>Vente</span></div><div class="list">${sales.map(saleRow).join('')}</div>` : ''}
    ${it.in_stock ? `<div class="actions" style="margin-bottom:10px">${['a_preparer', 'pret'].includes(it.status) ? '<button class="btn" id="onSale">Mettre « En vente »</button>' : ''}<button class="btn primary" id="sell">${icon('tag')}Vendu !</button></div>` : ''}
    <div class="actions"><button class="btn ghost" id="edit">Modifier</button><button class="btn ghost" id="del" style="color:var(--danger)">Supprimer</button></div>`);
  bindSaleRows(el);
  $('#sell', el)?.addEventListener('click', () => { close(); setTimeout(() => saleSheet(id), 180); });
  $('#onSale', el)?.addEventListener('click', async () => { await S.saveItem(id, { status: 'en_vente' }); close(); toast('En vente'); render(); });
  $('#edit', el).addEventListener('click', () => { close(); setTimeout(() => itemEditSheet(id), 180); });
  $('#del', el).addEventListener('click', async () => {
    if (!confirm(`Supprimer « ${it.name} » ?${sales.length ? ' Ses ventes restent enregistrées.' : ''}`)) return;
    await S.deleteItem(id); close(); toast('Article supprimé'); render();
  });
}

function itemEditSheet(id) {
  const it = S.item(id);
  const { el, close } = sheet('Modifier l\'article', `<form id="ef" autocomplete="off">
    ${field('Nom', text('name', it.name))}
    ${field('Statut', `<select name="status">${Object.entries(S.ITEM_STATUSES).map(([k, v]) => `<option value="${k}" ${k === it.status ? 'selected' : ''}>${v}</option>`).join('')}</select>`)}
    <div class="grid2">${field('Prix d\'achat', money('purchase_price', it.purchase_price))}${field('Frais d\'achat', money('purchase_fees', it.purchase_fees))}</div>
    <div class="grid2">${field('Réparation', money('repair_cost', it.repair_cost))}${field('Nettoyage', money('cleaning_cost', it.cleaning_cost))}</div>
    <div class="grid2">${field('Revente visée', money('target_price', it.target_price))}${field('Prix minimum', money('min_price', it.min_price))}</div>
    <div class="grid2">${field('Catégorie', text('category', it.category, '', 'list="dl-cat"'))}${field('Marque', text('brand', it.brand, '', 'list="dl-brand"'))}</div>
    <div class="grid2">${field('Emplacement', text('location', it.location))}${field('Date d\'achat', `<input type="date" name="purchase_date" value="${esc(it.purchase_date || '')}">`)}</div>
    ${field('Notes', `<textarea name="notes" rows="2">${esc(it.notes || '')}</textarea>`)}
    <button class="btn primary block" type="submit">Enregistrer</button></form>${datalist('dl-cat', categories())}${datalist('dl-brand', brands())}`);
  $('#ef', el).addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = formData(e.target);
    if (!d.name.trim()) return toast('Le nom est obligatoire', false);
    const out = { ...d, name: d.name.trim() };
    for (const k of ['purchase_price', 'purchase_fees', 'repair_cost', 'cleaning_cost']) out[k] = amount(d[k]) || 0;
    for (const k of ['target_price', 'min_price']) out[k] = amount(d[k]);
    for (const k of ['category', 'brand', 'location', 'notes', 'purchase_date']) out[k] = d[k].trim() || null;
    await S.saveItem(id, out); close(); toast('Enregistré'); render();
  });
}

// ----- Vente
function saleSheet(itemId) {
  const stockItems = S.db.items.map(S.decorateItem).filter((i) => i.in_stock).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  if (!stockItems.length && !itemId) return toast('Aucun article en stock', false);
  let chosen = itemId ? S.decorateItem(S.item(itemId)) : null;
  const pack = S.setting('default_packaging');
  const { el, close } = sheet('Nouvelle vente', `<div id="pick"></div><form id="vf" autocomplete="off" class="${chosen ? '' : 'hidden'}">
    ${field('Vendu sur', seg('platform', S.PLATFORMS, 'vinted'))}
    <div class="grid2">${field('Prix de vente *', money('sale_price', chosen && chosen.target_price ? chosen.target_price : ''))}${field('Date', `<input type="date" name="sale_date" value="${S.today()}">`)}</div>
    <div class="grid2">${field('Frais plateforme', money('platform_fees', '', 'auto'))}${field('Livraison à ta charge', money('shipping_cost'))}</div>
    <details class="more"><summary>Autres frais, coût de l'article</summary>
      <div class="grid2">${field('Emballage', money('packaging_cost', pack))}${field('Frais de transaction', money('transaction_fees'))}</div>
      <div class="grid2">${field('Autres coûts', money('extra_costs'))}${field('Coût de l\'article', money('item_cost', chosen ? chosen.total_cost : ''))}</div>
    </details>
    ${field('Paiement', seg('payment_status', { en_attente: 'En attente', recu: 'Reçu' }, 'en_attente'))}
    ${field('Colis', seg('delivery_status', { a_expedier: 'À expédier', expedie: 'Expédié', livre: 'Livré' }, 'a_expedier'))}
    <div id="vres"></div>
    <button class="btn primary block" type="submit">Enregistrer la vente</button></form>`);
  const form = $('#vf', el);
  const preview = () => {
    if (!chosen) return;
    const d = formData(form);
    const fees = d.platform_fees === '' ? calc.platformFees(amount(d.sale_price), S.feeRule(d.platform)) : amount(d.platform_fees);
    const s = { sale_price: amount(d.sale_price), platform_fees: fees, shipping_cost: amount(d.shipping_cost), packaging_cost: amount(d.packaging_cost),
      transaction_fees: amount(d.transaction_fees), extra_costs: amount(d.extra_costs), item_cost: d.item_cost === '' ? chosen.total_cost : amount(d.item_cost) };
    const p = calc.saleProfit(s);
    $('#vres', el).innerHTML = amount(d.sale_price) ? `<div class="result" style="padding:12px 14px"><div class="verdict"><div><div class="muted small">Bénéfice net</div><div class="profit ${cls(p)}" style="font-size:24px">${eur(p)}</div></div>
      <div style="text-align:right" class="small muted">Marge ${pct(calc.saleMargin(s))}<br>ROI ${pct(calc.saleRoi(s))}</div></div></div>` : '';
  };
  const drawPick = (q = '') => {
    if (chosen) {
      $('#pick', el).innerHTML = `<div class="list"><div class="row"><div class="main"><div class="title">${esc(chosen.name)}</div><div class="meta">${esc(chosen.sku || '')} · coût ${eur(chosen.total_cost)}</div></div>${itemId ? '' : '<button class="btn sm" id="change" type="button">Changer</button>'}</div></div>`;
      $('#change', el)?.addEventListener('click', () => { chosen = null; form.classList.add('hidden'); drawPick(); });
      form.classList.remove('hidden');
      preview();
      return;
    }
    $('#pick', el).innerHTML = `<div class="search">${icon('search')}<input id="pq" type="search" placeholder="Quel article as-tu vendu ?" value="${esc(q)}"></div><div class="list picker" id="pl"></div>`;
    const list = () => {
      const qq = $('#pq', el).value.trim().toLowerCase();
      const rows = stockItems.filter((i) => !qq || [i.name, i.brand, i.sku].some((v) => (v || '').toLowerCase().includes(qq)));
      $('#pl', el).innerHTML = rows.length ? rows.map((i) => `<button class="row" data-pick="${i.id}" type="button"><div class="main"><div class="title">${esc(i.name)}</div><div class="meta">${itemStatusPill(i.status)}<span>${esc(i.sku || '')}</span></div></div><div class="right"><div class="amount">${i.target_price ? eur(i.target_price) : ''}</div><div class="sub">coût ${eur(i.total_cost)}</div></div></button>`).join('') : '<div class="empty">Aucun article trouvé</div>';
    };
    list();
    $('#pq', el).addEventListener('input', list);
    $('#pl', el).addEventListener('click', (e) => {
      const b = e.target.closest('[data-pick]'); if (!b) return;
      chosen = stockItems.find((i) => i.id === +b.dataset.pick);
      $('[name="item_cost"]', form).value = String(chosen.total_cost).replace('.', ',');
      if (chosen.target_price && !$('[name="sale_price"]', form).value) $('[name="sale_price"]', form).value = String(chosen.target_price).replace('.', ',');
      drawPick();
    });
  };
  drawPick();
  bindSegs(form, preview);
  form.addEventListener('input', preview);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = formData(form);
    if (amount(d.sale_price) === null) return toast('Indique le prix de vente', false);
    const { toRemove } = await S.createSale({
      item_id: chosen.id, platform: d.platform, sale_date: d.sale_date, sale_price: amount(d.sale_price),
      platform_fees: d.platform_fees === '' ? null : amount(d.platform_fees), shipping_cost: amount(d.shipping_cost) || 0,
      packaging_cost: amount(d.packaging_cost) || 0, transaction_fees: amount(d.transaction_fees) || 0, extra_costs: amount(d.extra_costs) || 0,
      item_cost: d.item_cost === '' ? null : amount(d.item_cost), payment_status: d.payment_status, delivery_status: d.delivery_status,
    });
    close(); toast('Vente enregistrée'); render();
    if (toRemove.length) setTimeout(() => removeListingsSheet(toRemove), 300);
  });
}

/** Anti double vente : l'utilisateur retire lui-même ses autres annonces. Rien n'est modifié sur les plateformes. */
function removeListingsSheet(list) {
  const { el } = sheet('Retire tes autres annonces', `<p class="muted" style="margin-top:0">Cet article est encore en ligne ailleurs. Retire-le toi-même pour éviter une double vente, puis coche.</p>
    <div class="list">${list.map((l) => `<div class="row"><div class="main"><div class="title">${platformDot(l.platform)}</div><div class="meta">${l.price ? eur(l.price) : ''}</div></div>
      ${l.url ? `<a class="btn sm" href="${esc(l.url)}" target="_blank" rel="noopener">Ouvrir</a>` : ''}<button class="btn sm primary" data-rm="${l.id}">J'ai retiré</button></div>`).join('')}</div>
    <button class="btn block" data-close>Plus tard</button>`);
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    await S.markListingRemoved(+b.dataset.rm); b.textContent = '✓ Retirée'; b.disabled = true; b.classList.remove('primary');
  });
}

function saleEditSheet(id) {
  const s = S.decorateSale(S.sale(id));
  const { el, close } = sheet(s.item_name || 'Vente', `
    <div class="result"><div class="verdict"><div><div class="muted small">Bénéfice net ${s.finalized ? '(réel)' : '(estimé)'}</div><div class="profit ${cls(s.profit)}">${eur(s.profit)}</div></div>
      <div style="text-align:right" class="small muted">${platformDot(s.platform)}<br>${dateFr(s.sale_date)}</div></div>
      <div class="stats"><div><span>Prix</span><b>${eur(s.sale_price)}</b></div><div><span>Marge</span><b>${pct(s.margin)}</b></div><div><span>ROI</span><b>${pct(s.roi)}</b></div></div></div>
    <form id="sef" autocomplete="off">
    ${field('Paiement', seg('payment_status', S.PAYMENT, s.payment_status))}
    ${field('Colis', seg('delivery_status', S.DELIVERY, s.delivery_status))}
    <details class="more"><summary>Montants, retour, annulation</summary>
      <div class="grid2">${field('Prix de vente', money('sale_price', s.sale_price))}${field('Frais plateforme', money('platform_fees', s.platform_fees))}</div>
      <div class="grid2">${field('Livraison à ta charge', money('shipping_cost', s.shipping_cost))}${field('Emballage', money('packaging_cost', s.packaging_cost))}</div>
      <div class="grid2">${field('Coût de l\'article', money('item_cost', s.item_cost))}${field('Autres coûts', money('extra_costs', s.extra_costs))}</div>
      ${field('Type de vente', `<select name="status">${Object.entries(S.SALE_STATUS).map(([k, v]) => `<option value="${k}" ${k === s.status ? 'selected' : ''}>${v}</option>`).join('')}</select>`)}
      <div class="grid2">${field('Remboursé', money('refund_amount', s.refund_amount))}${field('Frais de retour', money('return_cost', s.return_cost))}</div>
    </details>
    <button class="btn primary block" type="submit">Enregistrer</button>
    <button class="btn ghost block" type="button" id="sdel" style="color:var(--danger);margin-top:8px">Supprimer la vente</button></form>`);
  bindSegs(el);
  $('#sef', el).addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = formData(e.target);
    const out = { payment_status: d.payment_status, delivery_status: d.delivery_status, status: d.status };
    for (const k of ['sale_price', 'platform_fees', 'shipping_cost', 'packaging_cost', 'item_cost', 'extra_costs', 'refund_amount', 'return_cost']) out[k] = amount(d[k]) || 0;
    await S.saveSale(id, out); close(); toast('Vente mise à jour'); render();
  });
  $('#sdel', el).addEventListener('click', async () => {
    if (!confirm('Supprimer cette vente ? L\'article repasse en stock.')) return;
    await S.deleteSale(id); close(); toast('Vente supprimée'); render();
  });
}

// ---------------------------------------------------------------- Démarrage
export async function start() {
  applyTheme();
  matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applyTheme);
  try { await S.init(); } catch (e) {
    $('#main').innerHTML = `<div class="card"><h2>Stockage indisponible</h2><p class="muted">Safari bloque l'enregistrement des données (navigation privée ?). Ouvre ResellQ dans un onglet normal.</p></div>`;
    return;
  }
  $('#plusBtn').addEventListener('click', plusSheet);
  window.addEventListener('hashchange', render);
  render();
  // Revient au premier plan : le rappel de sauvegarde est réévalué.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('.sheet-wrap') && current !== 'analyse') render(); });
  // Réseau perdu ou retrouvé : le bouton « Analyser » se met à jour.
  for (const ev of ['online', 'offline']) window.addEventListener(ev, () => { if (current === 'analyse' && !an.busy) render(); });
}
