// Analyse photo par IA en ligne (Claude), directement depuis le téléphone, avec TA clé API Anthropic.
// - La clé est saisie dans ⚙︎ et gardée uniquement sur ce téléphone (IndexedDB, hors sauvegardes). Jamais dans ce code.
// - Les photos (au plus 3, réduites à 1024 px) et ta note partent chez Anthropic, uniquement quand tu touches « Analyser ».
// - L'IA identifie l'objet et estime les prix ; le verdict est calculé par les règles de l'application (js/rules.js).
// Même logique que server/modules/cloud-ai.js et server/modules/analyst.js de l'application PC.
import * as A from './rules.js';

// Tarifs publics Anthropic en dollars par million de jetons (vérifiés le 29/11/2026).
export const MODELS = {
  'claude-opus-5-5': { label: 'Opus 5.5 · le plus précis', in: 4, out: 20, fallback: true },
  'claude-sonnet-5-5': { label: 'Sonnet 5.5 · bon compromis', in: 2, out: 10, fallback: true },
  'claude-haiku-5-5': { label: 'Haiku 5.5 · très économique', in: 0.10, out: 0.50, fallback: false },
};
export const DEFAULT_MODEL = 'claude-opus-5-5';
export const DEFAULT_BUDGET = 5;
export const MAX_IMAGES = 3;
export const MAX_SIDE = 1024;
const WEB_SEARCH_USD = 0.01;   // 10 $ les 1 000 recherches
const USD_TO_EUR = 0.92;       // conversion approximative, affichée comme telle
const MAX_SEARCHES = 3;
const TIMEOUT_MS = 150 * 1000;

const r4 = (x) => Math.round(x * 10000) / 10000;
export const monthKey = (d = new Date()) => d.toISOString().slice(0, 7);
export const modelOf = (m) => (MODELS[m] ? m : DEFAULT_MODEL);
export const KEY_RE = /^sk-ant-[A-Za-z0-9_-]{20,}$/;
export const maskKey = (k) => (k ? `${k.slice(0, 10)}…${k.slice(-4)}` : '');

/** Coût estimé avant l'appel (approximatif). Photo ≈ 1 300 jetons à 1024 px, consignes ≈ 1 100, réponse et réflexion ≈ 2 500. */
export function estimate(model, { chars = 300, images = MAX_IMAGES, web = false } = {}) {
  const m = MODELS[model] || MODELS[DEFAULT_MODEL];
  const searches = web ? MAX_SEARCHES : 0;
  const input = 1100 + chars / 3.2 + Math.min(images, MAX_IMAGES) * 1300 + searches * 6000;
  const output = 2500 + searches * 300;
  const usd = (input * m.in + output * m.out) / 1e6 + searches * WEB_SEARCH_USD;
  return { usd: r4(usd), eur: r4(usd * USD_TO_EUR), approx: true };
}

/** Coût réel à partir des jetons facturés renvoyés par l'API. */
export function costOf(model, usage) {
  const m = MODELS[model] || MODELS[DEFAULT_MODEL];
  const inTok = (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) * 1.25 + (usage.cache_read_input_tokens || 0) * 0.1;
  const usd = (inTok * m.in + (usage.output_tokens || 0) * m.out) / 1e6 + (usage.web_search_requests || 0) * WEB_SEARCH_USD;
  return { usd: r4(usd), eur: r4(usd * USD_TO_EUR) };
}

/** Dépense du mois en cours (remise à zéro chaque mois). */
export function usageOf(raw, now = new Date()) {
  const u = raw && typeof raw === 'object' ? raw : {};
  return u.month === monthKey(now) ? { month: u.month, eur: Number(u.eur) || 0, n: Number(u.n) || 0 } : { month: monthKey(now), eur: 0, n: 0 };
}
export const addUsage = (raw, eur, now = new Date()) => { const u = usageOf(raw, now); return { month: u.month, eur: r4(u.eur + eur), n: u.n + 1 }; };

// ------------------------------------------------------------------ Consignes (mêmes que le PC, adaptées à la brocante)
export const systemPrompt = (web = false) => `Tu es un analyste senior en achat-revente (Vinted, Leboncoin, eBay). Style froid, factuel, chiffré, en français.
On te donne des photos d'un objet vu en brocante, vide-grenier ou dans une annonce, le prix demandé et parfois une note de l'acheteur. Tu dois :
1. Identifier le produit (marque, modèle exact, référence, taille ou capacité, coloris, année ou collection, catégorie). Lis les étiquettes, logos et inscriptions visibles.
2. Auditer les photos : défauts visibles, signaux d'alerte, risque de contrefaçon.
3. Estimer les prix auxquels CE produit se vend réellement en France (Vinted, eBay, Leboncoin) quand l'annonce est bien présentée (photos nettes, description complète) :
   - prix_moyen = prix de vente typique en 2 à 4 semaines pour ce modèle exact, dans cet état ;
   - prix_bas = prix pour vendre en moins de 7 jours ;
   - prix_haut = prix obtenu par un vendeur patient avec une annonce soignée.
   Raisonne d'abord sur le prix du neuf du modèle et sa cote en occasion, puis ajuste selon l'état réel.
   NE SOUS-ESTIME PAS par prudence : l'application calcule déjà elle-même un scénario prudent. Un prix trop bas est une erreur aussi grave qu'un prix trop haut.
   Le prix demandé n'est PAS le prix du marché : ne t'en sers pas comme plafond.
   Donne aussi la liquidité et la saisonnalité.
${web
    ? `Tu peux utiliser la recherche web, au plus 3 recherches ciblées, pour trouver des prix de VENTES CONCLUES de ce modèle exact en France (eBay « objets vendus », etc.) et des annonces comparables. Ajoute dans "marche.sources" jusqu'à 8 comparables réellement trouvés : {"titre","prix","url","type"} avec type "vendu" ou "en vente". N'invente jamais un prix ni un lien. Les ventes réelles du vendeur, si elles sont fournies, restent prioritaires.`
    : `Tu n'as pas accès à internet : tes prix viennent de tes connaissances (et des ventes réelles du vendeur si elles sont fournies, à privilégier).`} Indique honnêtement ta confiance.
Si tu ne reconnais pas le modèle exact, dis-le dans "observations", baisse la confiance et donne une fourchette pour la catégorie.
N'invente jamais un détail non visible ou non écrit : mets null.
Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, avec exactement cette structure :
{"produit":{"marque":null,"modele":null,"reference":null,"taille":null,"coloris":null,"annee":null,"categorie":null},
 "etat":{"defauts":[],"signaux":[],"risque_contrefacon":"faible","observations":""},
 "marche":{"prix_bas":null,"prix_moyen":null,"prix_haut":null,"liquidite":"moyen","saisonnalite":"","confiance":"faible"${web ? ',"sources":[]' : ''}},
 "points_forts":[],"vigilance":[],"questions":[]}
Valeurs autorisées : "defauts" parmi ${Object.keys(A.DEFECTS).join(', ')} ; "signaux" parmi ${Object.keys(A.RED_FLAGS).join(', ')} ;
"risque_contrefacon" : faible, moyen ou eleve ; "liquidite" : eleve, moyen ou faible ; "confiance" : faible, moyenne ou haute.
Prix en euros (nombres). Listes courtes (3 éléments maximum, phrases brèves).`;

export function extractJson(text) {
  const s = String(text || '').replace(/```(?:json)?/gi, '');
  const start = s.indexOf('{'), end = s.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Réponse de l\'IA illisible. Réessaie.');
  try { return JSON.parse(s.slice(start, end + 1)); } catch { throw new Error('Réponse de l\'IA illisible. Réessaie.'); }
}

const str = (v, max = 160) => (v === null || v === undefined || v === '' ? '' : String(v).slice(0, max));
const price = (v) => { const n = Number(String(v ?? '').replace(',', '.').replace(/[^0-9.]/g, '')); return n > 0 && n < 100000 ? Math.round(n * 100) / 100 : null; };
const list = (v, max = 4) => (Array.isArray(v) ? v.map((x) => str(x, 220)).filter(Boolean).slice(0, max) : []);
export const plain = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const oneOf = (v, allowed, dflt) => (allowed.includes(plain(v)) ? plain(v) : dflt);

/** Remet la réponse du modèle dans un format sûr et prévisible (identique au PC). */
export function normalize(j) {
  const p = j.produit || {}, e = j.etat || {}, m = j.marche || {};
  return {
    product: { brand: str(p.marque), model: str(p.modele), reference: str(p.reference), size: str(p.taille), color: str(p.coloris), year: str(p.annee), category: str(p.categorie, 60) },
    defects: (Array.isArray(e.defauts) ? e.defauts : []).map(plain).filter((x) => A.DEFECTS[x]),
    redFlags: (Array.isArray(e.signaux) ? e.signaux : []).map(plain).filter((x) => A.RED_FLAGS[x]),
    risk: oneOf(e.risque_contrefacon, ['faible', 'moyen', 'eleve'], ''),
    observations: str(e.observations, 600),
    low: price(m.prix_bas), avg: price(m.prix_moyen), high: price(m.prix_haut),
    liquidity: oneOf(m.liquidite, ['eleve', 'moyen', 'faible'], ''),
    seasonality: str(m.saisonnalite, 300), confidence: oneOf(m.confiance, ['faible', 'moyenne', 'haute'], 'faible'),
    strengths: list(j.points_forts), warnings: list(j.vigilance), questions: list(j.questions),
    sources: (Array.isArray(m.sources) ? m.sources : []).slice(0, 8).map((x) => ({
      title: str(x && x.titre, 140), price: price(x && x.prix), url: /^https:\/\//i.test(String(x && x.url || '')) ? str(x.url, 400) : '',
      kind: /vendu|sold/i.test(String(x && x.type || '')) ? 'sold' : 'asking',
    })).filter((x) => x.title && x.price),
  };
}

export const SELLER_LEVELS = { standard: { bonus: 0, label: 'standard' }, soigne: { bonus: 0.10, label: 'soigné' }, premium: { bonus: 0.20, label: 'premium' } };

/** Niveau de vente (réglage partagé avec le PC) : les prix estimés par l'IA sont ajustés ; les prix bruts restent affichés. */
export function applyLevel(level, result) {
  const lv = SELLER_LEVELS[level] || SELLER_LEVELS.standard;
  const raw = { low: result.low, avg: result.avg, high: result.high };
  const out = { ...result };
  if (lv.bonus) for (const k of ['low', 'avg', 'high']) if (out[k]) out[k] = Math.round(out[k] * (1 + lv.bonus));
  return { ...out, raw, bonus: lv.bonus, level: lv.label };
}

/** Tes ventes réelles proches (mêmes mots, marque ou catégorie), données à l'IA comme repères. Même méthode que le PC. */
export function pastSales(sales, items, text) {
  const byItem = new Map(items.map((i) => [i.id, i]));
  const rows = sales.filter((s) => !['annulee', 'retournee'].includes(s.status) && Number(s.sale_price) > 0)
    .map((s) => ({ s, i: byItem.get(s.item_id) || {} }))
    .sort((a, b) => String(b.s.sale_date || '').localeCompare(String(a.s.sale_date || ''))).slice(0, 400);
  const words = new Set(plain(text).split(/[^a-z0-9]+/).filter((w) => w.length > 2));
  if (!rows.length || !words.size) return { text: '', count: 0 };
  const scored = rows.map(({ s, i }) => {
    const hay = plain([i.name || s.item_name, i.brand, i.category].join(' '));
    let sc = 0;
    for (const w of hay.split(/[^a-z0-9]+/)) if (w.length > 2 && words.has(w)) sc += 1;
    if (i.brand && words.has(plain(i.brand))) sc += 3;
    return { s, i, sc };
  }).filter((x) => x.sc >= 2).sort((a, b) => b.sc - a.sc).slice(0, 8);
  if (!scored.length) return { text: '', count: 0 };
  const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  return {
    count: scored.length,
    text: 'Ventes réelles récentes de CE vendeur pour des articles proches (ses photos et annonces sont soignées ; base-toi en priorité sur ces prix) :\n' +
      scored.map(({ s, i }) => `- ${[i.brand, i.name || s.item_name].filter(Boolean).join(' ')}${i.condition ? ' (' + i.condition + ')' : ''} : acheté ${fmt(i.purchase_price || 0)} €, vendu ${fmt(s.sale_price)} €${s.platform ? ' sur ' + s.platform : ''}${s.sale_date ? ' le ' + s.sale_date : ''}`).join('\n'),
  };
}

/** Délai de vente moyen de tes ventes dans une catégorie (au moins 3 ventes), comme le PC. */
export function categoryDays(sales, items, category) {
  const c = plain(category);
  if (!c) return null;
  const byItem = new Map(items.map((i) => [i.id, i]));
  const days = [];
  for (const s of sales) {
    if (['annulee', 'retournee'].includes(s.status) || !s.sale_date) continue;
    const i = byItem.get(s.item_id);
    if (!i || plain(i.category) !== c) continue;
    const start = i.purchase_date || String(i.created_at || '').slice(0, 10);
    if (!start) continue;
    const d = Math.round((Date.parse(s.sale_date.slice(0, 10)) - Date.parse(start.slice(0, 10))) / 86400000);
    if (Number.isFinite(d) && d >= 0) days.push(d);
  }
  if (days.length < 3) return null;
  return { value: Math.round(days.reduce((a, b) => a + b, 0) / days.length), source: `tes ventes en ${category}`, n: days.length };
}

export function buildText({ price: p, note, platform, past }) {
  return [
    platform ? `Lieu d'achat : ${platform}.` : '',
    p ? `Prix demandé : ${p} €.` : 'Prix demandé : non indiqué.',
    note ? `Note de l'acheteur :\n${str(note, 1500)}` : '',
    past || '',
  ].filter(Boolean).join('\n');
}

// ------------------------------------------------------------------ Appel à l'API
let sdkPromise;
const loadSdk = () => (sdkPromise ||= import('./vendor/anthropic-sdk.js'));

/** Messages d'erreur clairs, en français. */
export function friendly(e, Sdk) {
  if (Sdk) {
    if (e instanceof Sdk.APIUserAbortError) return Object.assign(new Error('Analyse annulée.'), { code: 'abort' });
    if (e instanceof Sdk.AuthenticationError) return new Error('Clé API refusée par Anthropic. Vérifie-la dans ⚙︎.');
    if (e instanceof Sdk.PermissionDeniedError) return new Error('Cette clé API n\'a pas accès à ce modèle. Choisis-en un autre dans ⚙︎.');
    if (e instanceof Sdk.NotFoundError) return new Error('Modèle d\'IA introuvable. Choisis-en un autre dans ⚙︎.');
    if (e instanceof Sdk.RateLimitError) return new Error('Trop de demandes à l\'IA : réessaie dans une minute.');
    if (e instanceof Sdk.BadRequestError) {
      if (/credit|balance|billing/i.test(e.message)) return new Error('Crédit Anthropic épuisé : recharge ton compte sur console.anthropic.com (Billing).');
      return new Error('Demande refusée par l\'IA : ' + String(e.message).slice(0, 200));
    }
    if (e instanceof Sdk.APIConnectionTimeoutError) return new Error('L\'IA n\'a pas répondu à temps (réseau faible ?). Réessaie.');
    if (e instanceof Sdk.APIConnectionError) return Object.assign(new Error('Pas de connexion à l\'IA : vérifie ton réseau (4G, Wi-Fi).'), { code: 'offline' });
    if (e instanceof Sdk.APIError) return new Error(`L'IA a renvoyé une erreur (${e.status || '?'}). Réessaie.`);
  }
  return e instanceof Error ? e : new Error(String(e));
}

/**
 * Lance l'analyse. opts : { key, model, web, images (data URL JPEG), price, note, platform, level, past, signal }
 * deps.makeClient(key) permet de tester sans réseau.
 * Renvoie { result, cost, model, usage } ; usage = jetons facturés (le coût est dû même si la réponse est inutilisable).
 */
export async function analyze(opts, deps = {}) {
  if (!opts.key) throw new Error('Ajoute ta clé API Anthropic dans ⚙︎ (Analyse photo).');
  const Sdk = deps.Sdk || (deps.makeClient ? null : await loadSdk());
  const model = modelOf(opts.model), web = Boolean(opts.web);
  const images = (opts.images || []).filter((d) => /^data:image\/(jpeg|png|webp);base64,/.test(d)).slice(0, MAX_IMAGES);
  if (!images.length) throw new Error('Prends au moins une photo.');
  const text = buildText({ price: opts.price, note: opts.note, platform: opts.platform, past: opts.past }) + `\n${images.length} photo(s) jointe(s).`;
  const content = [
    ...images.map((d) => { const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(d); return { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }; }),
    { type: 'text', text },
  ];
  const params = {
    model, max_tokens: 16000,
    system: systemPrompt(web),
    output_config: { effort: 'medium' },
    messages: [{ role: 'user', content }],
    ...(web ? { tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: MAX_SEARCHES, user_location: { type: 'approximate', country: 'FR' } }] } : {}),
    // Si le modèle principal refuse, l'API relance la même demande sur un autre modèle (fonction serveur d'Anthropic).
    ...(MODELS[model].fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}),
  };
  const client = deps.makeClient
    ? deps.makeClient(opts.key)
    // Appel direct depuis le navigateur : la clé est la tienne et ne sort que vers api.anthropic.com.
    : new Sdk.default({ apiKey: opts.key, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: TIMEOUT_MS });
  const usage = { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, web_search_requests: 0 };
  let resp;
  try {
    // Les recherches web peuvent mettre le tour en pause (pause_turn) : on le relance tel quel, 3 fois au plus.
    for (let i = 0; i < 4; i++) {
      resp = await client.beta.messages.create(params, { signal: opts.signal });
      const u = resp.usage || {};
      for (const k of ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens']) usage[k] += u[k] || 0;
      usage.web_search_requests += (u.server_tool_use && u.server_tool_use.web_search_requests) || 0;
      if (resp.stop_reason !== 'pause_turn') break;
      params.messages = [...params.messages, { role: 'assistant', content: resp.content }];
    }
  } catch (e) {
    const err = friendly(e, Sdk);
    err.cost = usage.input_tokens ? costOf(model, usage) : null;
    throw err;
  }
  const cost = costOf(model, usage);
  const fail = (msg) => Object.assign(new Error(msg), { cost });
  if (resp.stop_reason === 'refusal') throw fail('L\'IA a refusé d\'analyser ces photos. Utilise la saisie manuelle.');
  const answer = (resp.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  let result;
  try { result = normalize(extractJson(answer)); } catch { throw fail('Réponse de l\'IA illisible. Réessaie.'); }
  return { model: resp.model || model, result: applyLevel(opts.level, result), cost: { ...cost, searches: usage.web_search_requests }, usage };
}

/** Vérifie la clé sans frais (lecture de la fiche du modèle). */
export async function testKey(key, model, deps = {}) {
  const Sdk = deps.Sdk || (deps.makeClient ? null : await loadSdk());
  const client = deps.makeClient ? deps.makeClient(key) : new Sdk.default({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 20000 });
  try { await client.models.retrieve(modelOf(model)); return { ok: true }; } catch (e) { return { ok: false, error: friendly(e, Sdk).message }; }
}

// ------------------------------------------------------------------ Photos
/** Réduit une photo (côté le plus long 1024 px, JPEG) : envoi rapide en 4G et coût maîtrisé. Navigateur uniquement. */
export async function shrinkPhoto(file, max = MAX_SIDE, quality = 0.82) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Photo illisible.')); i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/jpeg', quality);
  } finally { URL.revokeObjectURL(url); }
}
