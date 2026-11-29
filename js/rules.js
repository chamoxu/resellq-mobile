// Copie fidèle de server/analyst.js de l'application PC (mêmes règles, mêmes résultats ; vérifié par test/parity.test.mjs).
// Analyste d'annonces : verdict ACHETER / NÉGOCIER / PASSER à partir de chiffres saisis (ou proposés par l'IA locale).
// Calculs purs, sans base de données ni réseau : testables isolément. Tous les montants sont en euros.
import { round2, num, platformFees } from './calc.js';

// Seuils par défaut de la méthode (brief « Dark Finance ») ; modifiables dans les Réglages (score d'affaire).
const RULES = { targetMargin: 0.30, minProfit: 15, minRoi: 0.25, maxDays: 30 };

/** Seuils effectifs : ceux passés en entrée (Réglages) sinon ceux par défaut. */
function rulesOf(r) {
  const n = (v, d, lo, hi) => { const x = Number(v); return Number.isFinite(x) && x >= lo && x <= hi ? x : d; };
  r = r || {};
  return { targetMargin: n(r.targetMargin, RULES.targetMargin, 0, 0.95), minProfit: n(r.minProfit, RULES.minProfit, 0, 10000), minRoi: n(r.minRoi, RULES.minRoi, 0, 20), maxDays: n(r.maxDays, RULES.maxDays, 1, 365) };
}

const DEFECTS = {
  usure: 'Usure visible', rayures: 'Rayures', taches: 'Taches', accrocs: 'Accrocs ou trous',
  semelles: 'Semelles usées', coins: 'Coins ou bords abîmés', ecran: 'Écran : pixels morts ou rayures',
  boite: 'Boîte absente ou abîmée', incomplet: 'Accessoires manquants', panne: 'Fonctionnement non prouvé',
};
const RED_FLAGS = {
  floues: 'Photos floues ou trop peu nombreuses', angles: 'Angles clés manquants (étiquettes, semelles, n° de série)',
  eclairage: 'Éclairage ou filtres trompeurs', incoherences: 'Description et photos incohérentes',
  compte: 'Compte vendeur récent ou sans avis', prix_bas: 'Prix anormalement bas pour le modèle',
  stock_photo: 'Photos reprises du web (pas l\'article réel)',
};
const FLAG_WEIGHT = { floues: 1, angles: 1, eclairage: 0.5, incoherences: 1, compte: 1, prix_bas: 1.5, stock_photo: 1.5 };
const LIQUIDITY = {
  eleve: { label: 'Élevé', days: '3 à 7 jours', est: 5, pts: 2 },
  moyen: { label: 'Moyen', days: '15 à 30 jours', est: 21, pts: 1.2 },
  faible: { label: 'Faible', days: '45 jours et plus', est: 50, pts: 0.3 },
};
const RISK_LABEL = { faible: 'Faible', moyen: 'Moyen', eleve: 'Élevé' };

/**
 * Frais de protection acheteur estimés selon la plateforme d'achat.
 * Vinted : 0,70 € + 5 % du prix (barème public « Protection acheteurs », à vérifier sur l'annonce).
 * Autres plateformes : non estimé (0), à saisir si l'annonce en affiche.
 */
function buyerProtection(platform, price) {
  if (platform === 'vinted') return { fixed: 0.7, pct: 0.05, amount: round2(0.7 + 0.05 * num(price)), estimated: true };
  return { fixed: 0, pct: 0, amount: 0, estimated: false };
}

/** Risque de contrefaçon déduit des signaux d'alerte (si non choisi manuellement). */
function autoRisk(flags) {
  const pts = (flags || []).reduce((a, f) => a + (FLAG_WEIGHT[f] || 0), 0);
  return pts >= 3 ? 'eleve' : pts >= 1.5 ? 'moyen' : 'faible';
}

/**
 * input : {
 *   price, shipping, protection ('' = auto), buyPlatform,
 *   low, avg, high (prix de revente réellement vendus), sellFeeRule {pct, fixed},
 *   repair, packaging, boost, liquidity ('eleve'|'moyen'|'faible'), fast48 (bool),
 *   defects [], redFlags [], risk ('' = auto | 'faible'|'moyen'|'eleve'),
 *   rules { targetMargin, minProfit, minRoi, maxDays } (Réglages), days { value, source } (délai de vente connu, ex. tes ventes)
 * }
 * Le verdict vient uniquement de ce calcul : l'IA ne fait que proposer des valeurs (prix, état) que tu peux corriger.
 */
function analyzeListing(input) {
  const RULES = rulesOf(input.rules);
  const price = num(input.price), shipping = num(input.shipping);
  const autoProt = buyerProtection(input.buyPlatform, price);
  const manualProt = input.protection !== '' && input.protection !== null && input.protection !== undefined;
  const protection = manualProt ? num(input.protection) : autoProt.amount;
  const protPct = manualProt ? 0 : autoProt.pct, protFixed = manualProt ? protection : autoProt.fixed;
  const acquisition = round2(price + shipping + protection);
  const extras = round2(num(input.repair) + num(input.packaging) + num(input.boost));
  const invested = round2(acquisition + extras);
  const rule = input.sellFeeRule || { pct: 0, fixed: 0 };
  const defects = (input.defects || []).filter((d) => DEFECTS[d]);
  const redFlags = (input.redFlags || []).filter((f) => RED_FLAGS[f]);
  const risk = RISK_LABEL[input.risk] ? input.risk : autoRisk(redFlags);
  const liquidity = LIQUIDITY[input.liquidity] ? input.liquidity : 'moyen';
  const fast48 = Boolean(input.fast48);

  const scenario = (resale) => {
    resale = num(resale);
    if (resale <= 0) return null;
    const fees = platformFees(resale, rule);
    const totalCost = round2(invested + fees);
    const profit = round2(resale - totalCost);
    return { resale: round2(resale), fees, totalCost, profit, margin: profit / resale, roi: invested > 0 ? profit / invested : null };
  };
  const low = num(input.low), avg = num(input.avg) || num(input.high) || low;
  const prudent = scenario(low || avg), realistic = scenario(avg);
  const optimistic = scenario(input.high);

  const base = { price, shipping, protection, protectionEstimated: !manualProt && autoProt.estimated, acquisition, extras, invested, risk, liquidity, fast48, defects, redFlags };
  if (!realistic || price <= 0) return { ...base, complete: false, rules: RULES };


  // Prix d'achat maximal (prix affiché) garantissant les seuils sur le scénario réaliste.
  const net = avg - realistic.fees - extras; // ce qui reste pour payer l'acquisition
  const caps = [net - RULES.targetMargin * avg];
  if (!fast48) caps.push(net - RULES.minProfit, (avg - realistic.fees - (1 + RULES.minRoi) * extras) / (1 + RULES.minRoi));
  const maxAcquisition = Math.min(...caps);
  const maxPrice = Math.max(0, Math.floor(((maxAcquisition - shipping - protFixed) / (1 + protPct)) * 2) / 2);

  const meetsRules = realistic.margin >= RULES.targetMargin &&
    (fast48 ? realistic.profit > 0 : realistic.profit >= RULES.minProfit && realistic.roi !== null && realistic.roi >= RULES.minRoi);

  // Délai de vente estimé : tes ventes passées si connues, sinon la liquidité du marché.
  const knownDays = input.days && input.days.value !== null && input.days.value !== undefined && input.days.value !== '' ? Number(input.days.value) : NaN;
  const estDays = fast48 ? 2 : Number.isFinite(knownDays) && knownDays >= 0 ? Math.round(knownDays) : LIQUIDITY[liquidity].est;
  const daysSource = fast48 ? 'rotation < 48 h' : Number.isFinite(knownDays) && knownDays >= 0 ? (input.days.source || 'historique') : 'liquidité du marché';
  const slow = estDays > RULES.maxDays;

  let verdict, reason;
  if (risk === 'eleve') { verdict = 'passer'; reason = 'Risque de contrefaçon élevé.'; }
  else if (meetsRules && price <= maxPrice + 0.001 && prudent.profit > 0 && !slow) { verdict = 'acheter'; reason = 'La marge tient même en vente rapide.'; }
  else if (meetsRules && price <= maxPrice + 0.001 && prudent.profit > 0 && slow) { verdict = 'negocier'; reason = `Marge correcte mais vente lente (≈ ${estDays} j, ton seuil : ${RULES.maxDays} j) : négocie pour compenser l'immobilisation.`; }
  else if (maxPrice > 0 && price <= maxPrice * 1.5) { verdict = 'negocier'; reason = `Rentable seulement à ${String(maxPrice).replace('.', ',')} € ou moins.`; }
  else { verdict = 'passer'; reason = maxPrice > 0 ? `Écart trop grand avec le prix cible (${String(maxPrice).replace('.', ',')} €).` : 'Aucun prix d\'achat ne permet d\'atteindre la marge visée.'; }

  // Score d'affaire sur 10 : règles fixes et lisibles (détail affiché à l'écran).
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r1 = (x) => Math.round(x * 10) / 10;
  const breakdown = [
    { key: 'marge', label: `Marge nette (cible ${Math.round(RULES.targetMargin * 100)} %)`, pts: r1(clamp(realistic.margin / RULES.targetMargin, 0, 1) * 3), max: 3 },
    { key: 'roi', label: `ROI (cible ${Math.round(RULES.minRoi * 100)} %)`, pts: r1(clamp((realistic.roi || 0) / Math.max(RULES.minRoi * 2, 0.01), 0, 1) * 2), max: 2 },
    { key: 'delai', label: `Délai de vente ≈ ${estDays} j (${daysSource})`, pts: estDays <= 7 ? 2 : estDays <= RULES.maxDays ? 1 : 0, max: 2 },
    { key: 'risque', label: `Risque ${RISK_LABEL[risk].toLowerCase()}`, pts: { faible: 2, moyen: 1, eleve: 0 }[risk], max: 2 },
    { key: 'securite', label: 'Bénéfice même en vente rapide', pts: prudent.profit > 0 ? 1 : 0, max: 1 },
  ];
  const penalty = r1(Math.min(2.5, defects.length * 0.4 + redFlags.length * 0.3));
  if (penalty) breakdown.push({ key: 'etat', label: 'Défauts et signaux d\'alerte', pts: -penalty, max: 0 });
  let score = breakdown.reduce((a, b) => a + b.pts, 0);
  if (realistic.profit <= 0) score = Math.min(score, 3);
  if (verdict === 'passer') score = Math.min(score, 4.5);
  score = Math.round(clamp(score, 0, 10) * 2) / 2;

  return {
    ...base, complete: true, rules: RULES, prudent, realistic, optimistic, maxPrice, verdict, reason, score, breakdown, estDays, daysSource, slow,
    days: fast48 ? 'moins de 2 jours' : Number.isFinite(knownDays) && knownDays >= 0 ? `≈ ${estDays} jours` : LIQUIDITY[liquidity].days,
    target: verdict === 'negocier' ? maxPrice : null,
  };
}

/** Familles d'articles, pour adapter les questions au vendeur. */
function family(text) {
  const t = String(text || '').toLowerCase();
  if (/(chaussure|basket|sneaker|jordan|dunk|yeezy|air max|boots|bottes|escarpin)/.test(t)) return 'chaussures';
  if (/(console|iphone|samsung|t[ée]l[ée]phone|ordinateur|pc |macbook|ipad|tablette|casque|appareil photo|objectif|high-tech|[ée]lectronique|switch|playstation|ps[345]|xbox|game ?boy|montre connect|enceinte|airpods)/.test(t)) return 'electronique';
  if (/(sac|louis vuitton|gucci|chanel|herm[eè]s|prada|dior|maroquinerie|portefeuille|montre|bijou|rolex|omega)/.test(t)) return 'luxe';
  if (/(pull|sweat|veste|manteau|jean|pantalon|t-shirt|chemise|robe|jupe|doudoune|v[êe]tement|hoodie|polo)/.test(t)) return 'vetements';
  return 'autre';
}

const FAMILY_QUESTIONS = {
  chaussures: ['Photo des semelles et de l\'intérieur (étiquette avec taille et code produit) ?', 'La boîte d\'origine est-elle fournie ?', 'Pointure exacte et longueur intérieure ?'],
  electronique: ['Courte vidéo de l\'appareil allumé et en fonctionnement ?', 'Numéro de série et état de la batterie ?', 'Accessoires et chargeur fournis ? Compte (iCloud, Google, console) bien déconnecté ?'],
  luxe: ['Preuve d\'achat (facture, ticket) disponible ?', 'Photo du numéro de série, date code ou certificat ?', 'Photos nettes des coutures, de la quincaillerie et des logos ?'],
  vetements: ['Photo de l\'étiquette (taille et composition) ?', 'Mesures à plat (aisselle à aisselle, longueur) ?', 'Odeur de tabac, animaux ou défauts non photographiés ?'],
  autre: ['Photos supplémentaires sous tous les angles, en lumière naturelle ?', 'Article complet et fonctionnel ?'],
};

/** Textes d'aide : points forts, vigilance, questions et message de négociation. */
function narrative(r, ctx = {}) {
  const fam = family([ctx.category, ctx.title, ctx.brand, ctx.model].join(' '));
  const strengths = [], warnings = [], questions = [...FAMILY_QUESTIONS[fam]];
  if (r.complete) {
    if (r.prudent.profit > 0) strengths.push(`Bénéfice positif même en vente rapide (${r.prudent.profit.toFixed(2).replace('.', ',')} €).`);
    if (r.realistic.roi >= 0.5) strengths.push(`ROI réaliste solide (${Math.round(r.realistic.roi * 100)} %).`);
    if (r.liquidity === 'eleve') strengths.push('Article liquide : il part vite au prix du marché.');
    if (r.risk === 'faible' && !r.redFlags.length) strengths.push('Aucun signal d\'alerte relevé sur l\'annonce.');
    if (r.realistic.profit < r.rules.minProfit) warnings.push(`Bénéfice réaliste sous ${r.rules.minProfit} € : marge trop fine pour le temps passé.`);
    if (r.realistic.roi !== null && r.realistic.roi < r.rules.minRoi) warnings.push(`ROI réaliste sous ${Math.round(r.rules.minRoi * 100)} %.`);
    if (r.slow) warnings.push(`Vente lente estimée (≈ ${r.estDays} j, au-delà de ton seuil de ${r.rules.maxDays} j).`);
    if (r.prudent.profit <= 0) warnings.push('Perte en cas de vente rapide : peu de marge de sécurité.');
    if (r.liquidity === 'faible') warnings.push('Liquidité faible : risque de stock dormant.');
  }
  if (r.protectionEstimated) warnings.push('Frais de protection acheteur estimés (0,70 € + 5 %) : vérifie le montant exact affiché sur l\'annonce.');
  if (r.risk !== 'faible') warnings.push(`Risque de contrefaçon ${RISK_LABEL[r.risk].toLowerCase()} : exige des preuves avant de payer.`);
  for (const d of r.defects) warnings.push(DEFECTS[d] + '.');
  for (const f of r.redFlags) warnings.push(RED_FLAGS[f] + '.');
  if (r.redFlags.includes('angles')) questions.unshift('Peux-tu envoyer les photos manquantes (étiquettes, numéro de série, dessous) ?');
  if (r.redFlags.includes('stock_photo')) questions.unshift('Peux-tu envoyer une photo de l\'article réel avec un papier portant ton pseudo et la date ?');
  if (r.defects.includes('panne')) questions.unshift('Peux-tu filmer l\'article en fonctionnement ?');

  let message = '';
  if (r.complete && r.verdict === 'negocier') {
    const name = [ctx.brand, ctx.model].filter(Boolean).join(' ') || ctx.title || 'votre article';
    const why = r.defects.length ? ` Vu l'état (${r.defects.map((d) => DEFECTS[d].toLowerCase()).slice(0, 2).join(', ')}), ` : ' ';
    message = `Bonjour, ${name} m'intéresse.${why}je peux vous proposer ${String(r.target).replace('.', ',')} €, avec paiement immédiat via la plateforme. Je peux conclure aujourd'hui si ça vous convient. Bonne journée !`;
  }
  return { family: fam, strengths, warnings, questions: [...new Set(questions)].slice(0, 6), message };
}

export { analyzeListing, rulesOf, narrative, buyerProtection, autoRisk, family, RULES, DEFECTS, RED_FLAGS, LIQUIDITY, RISK_LABEL };
