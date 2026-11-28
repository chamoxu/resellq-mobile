// Calculs métier : copie fidèle de server/calc.js de l'application PC (mêmes règles, mêmes résultats).

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const num = (n) => (n === null || n === undefined || n === '' || isNaN(Number(n)) ? 0 : Number(n));

/** Coût total d'acquisition d'un article. */
export function itemTotalCost(item) {
  return round2(num(item.purchase_price) + num(item.purchase_fees) + num(item.repair_cost) + num(item.cleaning_cost) + num(item.other_costs));
}

/** Bénéfice net d'une vente (voir README du PC). */
export function saleProfit(sale) {
  if (sale.status === 'annulee') return 0;
  const cashed = num(sale.sale_price) - num(sale.refund_amount);
  const costs = num(sale.platform_fees) + num(sale.transaction_fees) + num(sale.shipping_cost) +
    num(sale.packaging_cost) + num(sale.extra_costs) + num(sale.return_cost);
  const itemCost = sale.status === 'retournee' ? 0 : num(sale.item_cost);
  return round2(cashed - itemCost - costs);
}

export function saleRoi(sale) {
  const cost = num(sale.item_cost);
  if (!cost || sale.status === 'retournee' || sale.status === 'annulee') return null;
  return saleProfit(sale) / cost;
}

export function saleMargin(sale) {
  const cashed = num(sale.sale_price) - num(sale.refund_amount);
  if (!cashed) return null;
  return saleProfit(sale) / cashed;
}

/** Vente « réelle » : argent reçu et colis livré, sans retour ni annulation. */
export function isFinalized(sale) {
  return sale.payment_status === 'recu' && sale.delivery_status === 'livre' && sale.status !== 'retournee' && sale.status !== 'annulee';
}

export function platformFees(price, rule) {
  if (!rule) return 0;
  return round2(num(price) * num(rule.pct) / 100 + num(rule.fixed));
}

/** Calculateur de rentabilité avant achat (identique au PC). */
export function evaluateDeal(input, criteria) {
  const buy = num(input.buy), sell = num(input.sell);
  const shipping = num(input.shipping), repair = num(input.repair), other = num(input.other);
  const manualFees = input.fees !== null && input.fees !== undefined && input.fees !== '';
  const pct = manualFees ? 0 : num(input.feeRule && input.feeRule.pct) / 100;
  const fixed = manualFees ? num(input.fees) : num(input.feeRule && input.feeRule.fixed);
  const fees = round2(sell * pct + fixed);
  const investment = buy + repair + other;
  const profit = round2(sell - fees - shipping - investment);
  const roi = investment > 0 ? profit / investment : null;
  const margin = sell > 0 ? profit / sell : null;

  const m = num(criteria.minMargin) / 100, r = num(criteria.minRoi) / 100, p = num(criteria.minProfit);
  const extra = repair + other;
  const netBeforeBuy = sell - fees - shipping - extra;
  const maxBuy = Math.min(netBeforeBuy - p, netBeforeBuy - m * sell, (sell - fees - shipping - (1 + r) * extra) / (1 + r));
  const denom = 1 - pct;
  const cost = investment;
  const candidates = [
    denom > 0 ? (p + fixed + shipping + cost) / denom : Infinity,
    denom - m > 0 ? (fixed + shipping + cost) / (denom - m) : Infinity,
    denom > 0 ? ((1 + r) * cost + fixed + shipping) / denom : Infinity,
  ];
  const minSell = Math.max(...candidates);

  const warnings = [];
  if (sell <= 0) warnings.push('Indique un prix de revente envisagé.');
  if (profit < p) warnings.push(`Bénéfice inférieur à ton minimum (${p} €).`);
  if (margin !== null && margin < m) warnings.push(`Marge inférieure à ton minimum (${criteria.minMargin} %).`);
  if (roi !== null && roi < r) warnings.push(`ROI inférieur à ton minimum (${criteria.minRoi} %).`);
  if (profit <= 0) warnings.push('Opération à perte ou nulle avec ces hypothèses.');

  const safety = sell > 0 ? profit / sell : -1;
  let risk = 'faible';
  if (safety < 0.2 || profit <= 0) risk = 'élevé';
  else if (safety < 0.4) risk = 'moyen';
  if (investment >= 150 && risk === 'faible') risk = 'moyen';
  if (investment >= 400) risk = 'élevé';

  return {
    fees, investment: round2(investment), profit, roi, margin,
    maxBuy: round2(Math.max(0, maxBuy)),
    minSell: isFinite(minSell) ? round2(minSell) : null,
    safety, risk, ok: warnings.length === 0, warnings,
  };
}

export function daysBetween(a, b) {
  if (!a || !b) return null;
  const d1 = Date.parse(a.slice(0, 10)), d2 = Date.parse(b.slice(0, 10));
  if (isNaN(d1) || isNaN(d2)) return null;
  return Math.round((d2 - d1) / 86400000);
}

/** Lit un montant saisi au clavier français (« 12,5 », « 12 € »). null si vide. */
export function parseAmount(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/[€\s ]/g, '').replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return isNaN(n) ? null : n;
}
