// Données stockées sur le téléphone (IndexedDB). Mêmes tables et mêmes colonnes que la base SQLite du PC,
// pour que les sauvegardes JSON passent de l'un à l'autre sans conversion.
import * as calc from './calc.js';

export const TABLES = ['purchases', 'items', 'listings', 'sales', 'settings'];

// Colonnes du PC (server/db.js). Seules celles-ci partent dans une sauvegarde.
export const COLUMNS = {
  purchases: ['id', 'label', 'date', 'source', 'seller', 'price', 'travel_cost', 'shipping_cost', 'extra_costs', 'photos', 'notes', 'created_at', 'updated_at'],
  items: ['id', 'sku', 'name', 'category', 'brand', 'model', 'description', 'photos', 'purchase_id', 'purchase_date', 'purchase_price', 'purchase_fees',
    'repair_cost', 'cleaning_cost', 'other_costs', 'target_price', 'min_price', 'condition', 'location', 'notes', 'status', 'created_at', 'updated_at'],
  listings: ['id', 'item_id', 'platform', 'url', 'external_id', 'price', 'published_at', 'modified_at', 'status', 'views', 'favorites', 'notes',
    'last_sync', 'sync_source', 'created_at', 'updated_at'],
  sales: ['id', 'item_id', 'item_name', 'platform', 'sale_date', 'sale_price', 'platform_fees', 'shipping_cost', 'transaction_fees', 'packaging_cost',
    'extra_costs', 'item_cost', 'payment_status', 'delivery_status', 'status', 'refund_amount', 'return_cost', 'delivered_at', 'notes', 'created_at', 'updated_at'],
  settings: ['key', 'value'],
};

export const ITEM_STATUSES = {
  a_preparer: 'À préparer', pret: 'Prêt à vendre', en_vente: 'En vente', reserve: 'Réservé',
  vendu: 'Vendu', expedie: 'Expédié', livre: 'Livré', retour: 'Retour', perdu: 'Perdu', retire: 'Retiré de la vente',
};
export const PURCHASE_SOURCES = {
  brocante: 'Brocante', vide_grenier: 'Vide-grenier', vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay',
  marketplace: 'Marketplace', magasin: 'Magasin', autre: 'Autre',
};
export const PLATFORMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', autre: 'Autre' };
export const PAYMENT = { en_attente: 'En attente', recu: 'Reçu', rembourse: 'Remboursé' };
export const DELIVERY = { a_expedier: 'À expédier', expedie: 'Expédié', livre: 'Livré', retour: 'Retourné' };
export const SALE_STATUS = { normale: 'Normale', retournee: 'Retour (article revenu)', remboursee: 'Remboursement partiel', annulee: 'Annulée' };
export const OUT_OF_STOCK = ['vendu', 'expedie', 'livre', 'perdu'];

export const DEFAULT_SETTINGS = {
  goal_amount: '1000', goal_period: 'month', goal_start: '', goal_deadline: '',
  min_margin: '30', min_roi: '50', min_profit: '10',
  fees_vinted: JSON.stringify({ pct: 0, fixed: 0 }), fees_leboncoin: JSON.stringify({ pct: 0, fixed: 0 }),
  fees_ebay: JSON.stringify({ pct: 0, fixed: 0 }), fees_autre: JSON.stringify({ pct: 0, fixed: 0 }),
  default_packaging: '0.5',
  // Analyse photo : mêmes réglages (et mêmes noms) que l'Analyste du PC, donc partagés par les sauvegardes.
  deal_min_margin: '30', deal_min_profit: '15', deal_min_roi: '25', deal_max_days: '30', seller_level: 'soigne',
};

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const nowSql = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

// ---------------------------------------------------------------- IndexedDB
let idb;
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('resellq', 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const t of ['purchases', 'items', 'listings', 'sales']) if (!d.objectStoreNames.contains(t)) d.createObjectStore(t, { keyPath: 'id' });
      if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'key' });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function done(tx) { return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); }
function getAll(store) {
  return new Promise((res, rej) => { const r = idb.transaction(store).objectStore(store).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

// Tout est gardé en mémoire (quelques milliers de lignes au plus) et écrit dans IndexedDB à chaque changement.
export const db = { purchases: [], items: [], listings: [], sales: [], settings: {}, meta: {} };

export async function init() {
  idb = await openDb();
  for (const t of ['purchases', 'items', 'listings', 'sales']) db[t] = await getAll(t);
  db.settings = { ...DEFAULT_SETTINGS };
  for (const r of await getAll('settings')) db.settings[r.key] = r.value;
  db.meta = {};
  for (const r of await getAll('meta')) db.meta[r.key] = r.value;
  if (!db.meta.device_id) await setMeta('device_id', Math.random().toString(36).slice(2, 8));
}

async function write(ops) {
  const stores = [...new Set(ops.map((o) => o[1]))];
  const tx = idb.transaction(stores, 'readwrite');
  for (const [op, store, val] of ops) {
    if (op === 'put') tx.objectStore(store).put(val);
    else if (op === 'del') tx.objectStore(store).delete(val);
    else if (op === 'clear') tx.objectStore(store).clear();
  }
  await done(tx);
}

export async function setMeta(key, value) { db.meta[key] = value; await write([['put', 'meta', { key, value }]]); }
export async function saveSettings(obj) {
  Object.assign(db.settings, obj);
  await write(Object.entries(obj).map(([key, value]) => ['put', 'settings', { key, value: String(value) }]));
  await touch();
}
export const setting = (k) => db.settings[k] ?? DEFAULT_SETTINGS[k];
export function feeRule(platform) { try { return JSON.parse(setting('fees_' + platform)); } catch { return { pct: 0, fixed: 0 }; } }
export const criteria = () => ({ minMargin: setting('min_margin'), minRoi: setting('min_roi'), minProfit: setting('min_profit') });

async function touch() { await setMeta('last_change', Date.now()); }

const nextId = (t) => db[t].reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;
const byId = (t, id) => db[t].find((r) => r.id === id);
export const item = (id) => byId('items', id);
export const sale = (id) => byId('sales', id);

function nextSku() {
  const skus = new Set(db.items.map((i) => i.sku));
  let i = 1, s;
  do { s = 'MOB-' + String(i).padStart(4, '0'); i++; } while (skus.has(s));
  return s;
}

// Champs propres au téléphone (préfixe « _ ») : jamais exportés vers le PC.
//   _mobile : créé sur le téléphone ; _sent : déjà envoyé au PC dans un fichier « nouveautés ».
async function put(t, row, isNew, quiet) {
  row.updated_at = nowSql();
  if (isNew) { row.created_at = row.updated_at; row._mobile = 1; }
  else if (!quiet && (!row._mobile || row._sent)) row._changed_after_send = 1;
  if (isNew) db[t].push(row);
  await write([['put', t, row]]);
  await touch();
  return row;
}

// ---------------------------------------------------------------- Articles et achats
export function decorateItem(it) {
  const cost = calc.itemTotalCost(it);
  const age = calc.daysBetween(it.purchase_date || (it.created_at || '').slice(0, 10), today());
  const active = db.listings.filter((l) => l.item_id === it.id && (l.status === 'active' || l.status === 'pause')).map((l) => l.platform);
  return { ...it, total_cost: cost, age_days: age, active_platforms: [...new Set(active)], in_stock: !OUT_OF_STOCK.includes(it.status) };
}

const ITEM_FIELDS = ['name', 'category', 'brand', 'model', 'description', 'purchase_date', 'purchase_price', 'purchase_fees', 'repair_cost',
  'cleaning_cost', 'other_costs', 'target_price', 'min_price', 'condition', 'location', 'notes', 'status'];

export async function saveItem(id, data) {
  const it = item(id);
  for (const k of ITEM_FIELDS) if (k in data) it[k] = data[k];
  return put('items', it, false);
}

/**
 * Achat rapide : crée l'achat et ses articles (lot = coût réparti à parts égales, comme sur le PC).
 * data: { name, qty, price, fees, source, date, category, brand, condition, target_price, min_price, location, notes }
 */
export async function quickPurchase(data) {
  const qty = Math.max(1, Math.min(50, parseInt(data.qty, 10) || 1));
  const date = data.date || today();
  const purchase = {
    id: nextId('purchases'), label: qty > 1 ? `${data.name} (lot de ${qty})` : data.name, date, source: data.source || 'autre', seller: null,
    price: data.price || 0, travel_cost: data.fees || 0, shipping_cost: 0, extra_costs: 0, photos: '[]', notes: data.notes || null,
  };
  await put('purchases', purchase, true);
  const share = (v, i) => (i === qty - 1 ? calc.round2(v - calc.round2(v / qty) * (qty - 1)) : calc.round2(v / qty));
  const created = [];
  for (let i = 0; i < qty; i++) {
    const src = PURCHASE_SOURCES[purchase.source];
    const it = {
      id: nextId('items'), sku: nextSku(), name: qty > 1 ? `${data.name} ${i + 1}/${qty}` : data.name,
      category: data.category || null, brand: data.brand || null, model: null, description: null, photos: '[]',
      purchase_id: purchase.id, purchase_date: date, purchase_price: share(calc.num(data.price), i), purchase_fees: share(calc.num(data.fees), i),
      repair_cost: 0, cleaning_cost: 0, other_costs: 0, target_price: data.target_price ?? null, min_price: data.min_price ?? null,
      condition: data.condition || null, location: data.location || null,
      notes: [src && purchase.source !== 'autre' ? `Acheté : ${src}` : '', data.notes || ''].filter(Boolean).join(' · ') || null,
      status: 'a_preparer',
    };
    created.push(await put('items', it, true));
  }
  return created;
}

export async function deleteItem(id) {
  const it = item(id);
  for (const s of db.sales.filter((x) => x.item_id === id)) { s.item_name = s.item_name || it.name; s.item_id = null; await write([['put', 'sales', s]]); }
  const ls = db.listings.filter((l) => l.item_id === id);
  db.listings = db.listings.filter((l) => l.item_id !== id);
  db.items = db.items.filter((x) => x.id !== id);
  await write([['del', 'items', id], ...ls.map((l) => ['del', 'listings', l.id])]);
  await touch();
}

// ---------------------------------------------------------------- Ventes
export function decorateSale(s) {
  const it = s.item_id ? item(s.item_id) : null;
  return { ...s, item_name: it ? it.name : s.item_name, sku: it ? it.sku : null, category: it ? it.category : null,
    profit: calc.saleProfit(s), roi: calc.saleRoi(s), margin: calc.saleMargin(s), finalized: calc.isFinalized(s) };
}

async function syncItemStatus(s) {
  if (!s.item_id) return;
  const it = item(s.item_id); if (!it) return;
  let st = 'vendu';
  if (s.status === 'annulee') st = db.listings.some((l) => l.item_id === it.id && ['active', 'pause'].includes(l.status)) ? 'en_vente' : 'pret';
  else if (s.status === 'retournee' || s.delivery_status === 'retour') st = 'retour';
  else if (s.delivery_status === 'livre') st = 'livre';
  else if (s.delivery_status === 'expedie') st = 'expedie';
  it.status = st;
  // Une vente pas encore envoyée au PC y mettra elle-même l'article à jour.
  await put('items', it, false, s._mobile && !s._sent);
}

/** Enregistre une vente. Renvoie les annonces encore en ligne ailleurs (à retirer soi-même). */
export async function createSale(data) {
  const it = item(data.item_id);
  const s = {
    id: nextId('sales'), item_id: it.id, item_name: it.name, platform: data.platform, sale_date: data.sale_date || today(),
    sale_price: data.sale_price, platform_fees: data.platform_fees ?? calc.platformFees(data.sale_price, feeRule(data.platform)),
    shipping_cost: data.shipping_cost || 0, transaction_fees: data.transaction_fees || 0, packaging_cost: data.packaging_cost || 0,
    extra_costs: data.extra_costs || 0, item_cost: data.item_cost ?? calc.itemTotalCost(it),
    payment_status: data.payment_status || 'en_attente', delivery_status: data.delivery_status || 'a_expedier', status: 'normale',
    _demo: it._demo ? 1 : undefined,
    refund_amount: 0, return_cost: 0, delivered_at: data.delivery_status === 'livre' ? (data.sale_date || today()) : null, notes: data.notes || null,
  };
  await put('sales', s, true);
  await syncItemStatus(s);
  // L'annonce de la plateforme de vente passe « Vendue ». Les autres ne sont jamais modifiées automatiquement.
  for (const l of db.listings.filter((x) => x.item_id === it.id && x.platform === s.platform && ['active', 'pause', 'brouillon'].includes(x.status))) {
    l.status = 'vendue'; l.modified_at = s.sale_date; await put('listings', l, false, true);
  }
  const toRemove = db.listings.filter((l) => l.item_id === it.id && l.platform !== s.platform && ['active', 'pause'].includes(l.status));
  return { sale: s, toRemove };
}

const SALE_EDIT = ['payment_status', 'delivery_status', 'status', 'refund_amount', 'return_cost', 'sale_price', 'platform_fees', 'shipping_cost',
  'transaction_fees', 'packaging_cost', 'extra_costs', 'item_cost', 'sale_date', 'platform', 'notes'];
export async function saveSale(id, data) {
  const s = sale(id);
  for (const k of SALE_EDIT) if (k in data) s[k] = data[k];
  if (s.delivery_status === 'livre' && !s.delivered_at) s.delivered_at = today();
  if (s.status === 'retournee' && s.delivery_status !== 'retour') s.delivery_status = 'retour';
  await put('sales', s, false);
  await syncItemStatus(s);
  return s;
}

export async function deleteSale(id) {
  const s = sale(id);
  db.sales = db.sales.filter((x) => x.id !== id);
  await write([['del', 'sales', id]]);
  if (s.item_id && item(s.item_id) && !db.sales.some((x) => x.item_id === s.item_id && x.status !== 'annulee')) {
    for (const l of db.listings.filter((x) => x.item_id === s.item_id && x.platform === s.platform && x.status === 'vendue')) { l.status = 'active'; await put('listings', l, false); }
    const it = item(s.item_id);
    it.status = db.listings.some((l) => l.item_id === it.id && ['active', 'pause'].includes(l.status)) ? 'en_vente' : 'pret';
    await put('items', it, false);
  }
  await touch();
}

export async function markListingRemoved(id) {
  const l = db.listings.find((x) => x.id === id);
  l.status = 'supprimee'; l.modified_at = today();
  await put('listings', l, false);
}

// ---------------------------------------------------------------- Tableau de bord
export function monthStats() {
  const t = today(), month = t.slice(0, 7);
  const sales = db.sales.map(decorateSale);
  let start = month + '-01';
  if (setting('goal_period') === 'since' && setting('goal_start')) start = setting('goal_start');
  const inPeriod = sales.filter((s) => s.sale_date >= start && s.sale_date <= t);
  const inMonth = sales.filter((s) => (s.sale_date || '').startsWith(month));
  const sum = (a, f) => calc.round2(a.reduce((x, y) => x + (f(y) || 0), 0));
  const stock = db.items.map(decorateItem).filter((i) => i.in_stock);
  return {
    goal: calc.num(setting('goal_amount')) || 1000,
    real: sum(inPeriod.filter((s) => s.finalized), (s) => s.profit),
    estimated: sum(inPeriod, (s) => s.profit),
    revenue: sum(inMonth.filter((s) => s.status !== 'annulee'), (s) => calc.num(s.sale_price) - calc.num(s.refund_amount)),
    salesCount: inMonth.filter((s) => s.status !== 'annulee').length,
    stockCount: stock.length,
    stockValue: sum(stock, (i) => i.total_cost),
    stockTarget: sum(stock, (i) => calc.num(i.target_price)),
    toShip: sales.filter((s) => s.delivery_status === 'a_expedier' && s.status !== 'annulee'),
    unpaid: sales.filter((s) => s.payment_status === 'en_attente' && s.status !== 'annulee' && s.delivery_status !== 'a_expedier'),
    dormant: stock.filter((i) => i.age_days >= 60).length,
    period: setting('goal_period'),
  };
}

// ---------------------------------------------------------------- Sauvegarde et synchro avec le PC
const clean = (t, r) => Object.fromEntries(COLUMNS[t].map((c) => [c, r[c] === undefined ? null : r[c]]));

/** Sauvegarde complète au format exact du PC (Import / Export, « Restaurer »). */
export function backup() {
  const out = { app: 'cockpit-revente', version: 1, exported_at: new Date().toISOString() };
  for (const t of ['purchases', 'items', 'listings', 'sales']) out[t] = db[t].map((r) => clean(t, r));
  out.settings = Object.entries(db.settings).map(([key, value]) => ({ key, value }));
  return out;
}

export function checkBackup(data) {
  if (!data || data.app !== 'cockpit-revente' || !Array.isArray(data.items)) throw new Error('Ce fichier n\'est pas une sauvegarde ResellQ.');
  return { items: data.items.length, sales: (data.sales || []).length, purchases: (data.purchases || []).length, exported_at: data.exported_at };
}

/** Remplace toutes les données du téléphone par une sauvegarde (du PC ou du téléphone). */
export async function restore(data) {
  checkBackup(data);
  const ops = [];
  for (const t of TABLES) ops.push(['clear', t]);
  for (const t of ['purchases', 'items', 'listings', 'sales']) {
    db[t] = (data[t] || []).map((r) => ({ ...r }));
    for (const r of db[t]) ops.push(['put', t, r]);
  }
  db.settings = { ...DEFAULT_SETTINGS };
  for (const r of data.settings || []) if (r && r.key) db.settings[r.key] = r.value;
  // Les réglages propres au PC (assistant IA…) sont gardés tels quels pour les renvoyer intacts.
  for (const [key, value] of Object.entries(db.settings)) ops.push(['put', 'settings', { key, value: String(value ?? '') }]);
  await write(ops);
  await setMeta('last_restore', Date.now());
  await setMeta('last_backup', Date.now());
  await touch();
}

export async function clearAll() {
  await write(TABLES.map((t) => ['clear', t]));
  for (const t of ['purchases', 'items', 'listings', 'sales']) db[t] = [];
  db.settings = { ...DEFAULT_SETTINGS };
  await touch();
}

/** Ce qui a été créé sur le téléphone et pas encore envoyé au PC. */
export function pending() {
  return {
    items: db.items.filter((i) => i._mobile && !i._sent && !i._demo),
    sales: db.sales.filter((s) => s._mobile && !s._sent && !s._demo),
    // Ventes ou articles déjà connus du PC puis modifiés ici : seule une sauvegarde complète les transmet.
    changed: [...db.items, ...db.sales].filter((r) => (!r._mobile || r._sent) && r._changed_after_send && !r._demo).length,
  };
}
export const pendingCount = () => { const p = pending(); return p.items.length + p.sales.length; };

// En-têtes = libellés de l'assistant d'import du PC : les colonnes sont reconnues automatiquement.
const ITEM_CSV = [['sku', 'SKU / référence'], ['name', 'Nom'], ['category', 'Catégorie'], ['brand', 'Marque'], ['model', 'Modèle'], ['description', 'Description'],
  ['purchase_date', 'Date d\'achat'], ['purchase_price', 'Prix d\'achat'], ['purchase_fees', 'Frais d\'achat'], ['repair_cost', 'Coût de réparation'],
  ['cleaning_cost', 'Coût de nettoyage'], ['other_costs', 'Autres coûts'], ['target_price', 'Prix de vente visé'], ['min_price', 'Prix minimum'],
  ['condition', 'État'], ['location', 'Emplacement'], ['notes', 'Notes'], ['status', 'Statut']];
const SALE_CSV = [['sku', 'SKU de l\'article'], ['item_name', 'Article vendu'], ['platform', 'Plateforme'], ['sale_date', 'Date de vente'], ['sale_price', 'Prix de vente'],
  ['platform_fees', 'Frais de plateforme'], ['shipping_cost', 'Livraison à ma charge'], ['transaction_fees', 'Frais de transaction'], ['packaging_cost', 'Emballage'],
  ['extra_costs', 'Coûts additionnels'], ['item_cost', 'Coût d\'achat de l\'article'], ['payment_status', 'Statut de paiement'], ['delivery_status', 'Statut de livraison'], ['notes', 'Notes']];

function csv(cols, rows) {
  const q = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '﻿' + [cols.map((c) => q(c[1])).join(';'), ...rows.map((r) => cols.map((c) => q(r[c[0]])).join(';'))].join('\r\n') + '\r\n';
}

/** Fichiers CSV des nouveautés, prêts pour l'assistant d'import du PC. */
export function pendingCsv() {
  const p = pending();
  const files = [];
  // Statut « À préparer » à l'import : la vente importée juste après met l'article à jour sur le PC.
  if (p.items.length) files.push({ kind: 'items', rows: p.items.length, text: csv(ITEM_CSV, p.items.map((i) => ({ ...i, status: ITEM_STATUSES[i.status] || '' }))) });
  if (p.sales.length) {
    files.push({ kind: 'sales', rows: p.sales.length, text: csv(SALE_CSV, p.sales.map((s) => {
      const it = s.item_id ? item(s.item_id) : null;
      return { ...s, sku: it ? it.sku : '', item_name: it ? it.name : s.item_name, platform: PLATFORMS[s.platform] || s.platform,
        payment_status: PAYMENT[s.payment_status], delivery_status: DELIVERY[s.delivery_status] };
    })) });
  }
  return files;
}

export async function markSent() {
  const p = pending();
  const ops = [];
  for (const r of [...p.items, ...p.sales]) { r._sent = 1; delete r._changed_after_send; }
  for (const r of p.items) ops.push(['put', 'items', r]);
  for (const r of p.sales) ops.push(['put', 'sales', r]);
  if (ops.length) await write(ops);
  await setMeta('last_backup', Date.now());
}

// ---------------------------------------------------------------- Données de démonstration
export async function loadDemo() {
  const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  const rows = [
    ['Veste Levi\'s Trucker', 'Vêtements', 'Levi\'s', 12, 45, 'brocante', 34],
    ['Nintendo DS Lite', 'Jeux vidéo', 'Nintendo', 25, 60, 'vide_grenier', 18],
    ['Lot 3 livres Astérix', 'Livres', '', 6, 22, 'brocante', 72],
    ['Sac Longchamp Pliage', 'Accessoires', 'Longchamp', 18, 55, 'vinted', 9],
    ['Lampe vintage laiton', 'Maison', '', 8, 35, 'vide_grenier', 95],
    ['Baskets Nike Air Max 90', 'Chaussures', 'Nike', 30, 75, 'leboncoin', 4],
  ];
  for (const [name, category, brand, price, target, source, ago] of rows) {
    const [it] = await quickPurchase({ name, category, brand, price, fees: 0, source, date: d(ago), target_price: target, min_price: Math.round(target * 0.75) });
    it.status = ago > 5 ? 'en_vente' : 'a_preparer'; await put('items', it, false);
  }
  const sold = await quickPurchase({ name: 'Pull Ralph Lauren', category: 'Vêtements', brand: 'Ralph Lauren', price: 7, source: 'brocante', date: d(20), target_price: 40 });
  await createSale({ item_id: sold[0].id, platform: 'vinted', sale_price: 38, sale_date: d(6), shipping_cost: 0, packaging_cost: 0.5, payment_status: 'recu', delivery_status: 'livre' });
  const sold2 = await quickPurchase({ name: 'Manette PS4', category: 'Jeux vidéo', brand: 'Sony', price: 10, source: 'vide_grenier', date: d(15), target_price: 30 });
  await createSale({ item_id: sold2[0].id, platform: 'leboncoin', sale_price: 28, sale_date: d(1), packaging_cost: 0.5 });
  for (const r of [...db.items, ...db.sales, ...db.purchases]) r._demo = 1;
  await write([...db.items.map((r) => ['put', 'items', r]), ...db.sales.map((r) => ['put', 'sales', r]), ...db.purchases.map((r) => ['put', 'purchases', r])]);
}
