// Règles de verdict : résultats attendus calculés par l'application PC (server/analyst.js), qui doivent être identiques ici.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeListing, narrative } from '../js/rules.js';

const CASES = [{"input": {"price": 10, "avg": 45, "low": 35, "high": 60, "buyPlatform": "brocante", "liquidity": "eleve", "sellFeeRule": {"pct": 0, "fixed": 0}, "packaging": 0.5, "rules": {"targetMargin": 0.3, "minProfit": 15, "minRoi": 0.25, "maxDays": 30}}, "expect": {"verdict": "acheter", "maxPrice": 29.5, "score": 10, "profit": 34.5, "protection": 0, "estDays": 5}}, {"input": {"price": 30, "avg": 45, "low": 35, "buyPlatform": "brocante", "liquidity": "moyen", "sellFeeRule": {"pct": 0, "fixed": 0}, "packaging": 0.5, "rules": {"targetMargin": 0.3, "minProfit": 15, "minRoi": 0.25, "maxDays": 30}}, "expect": {"verdict": "negocier", "maxPrice": 29.5, "score": 9, "profit": 14.5, "protection": 0, "estDays": 21}}, {"input": {"price": 80, "avg": 45, "buyPlatform": "brocante", "sellFeeRule": {"pct": 0, "fixed": 0}, "rules": {"targetMargin": 0.3, "minProfit": 15, "minRoi": 0.25, "maxDays": 30}}, "expect": {"verdict": "passer", "maxPrice": 30, "score": 3, "profit": -35, "protection": 0, "estDays": 21}}, {"input": {"price": 20, "avg": 60, "low": 50, "buyPlatform": "vinted", "liquidity": "faible", "sellFeeRule": {"pct": 0, "fixed": 0}, "rules": {"targetMargin": 0.3, "minProfit": 15, "minRoi": 0.25, "maxDays": 30}}, "expect": {"verdict": "negocier", "maxPrice": 39, "score": 8, "profit": 38.3, "protection": 1.7, "estDays": 50}}, {"input": {"price": 5, "avg": 100, "low": 80, "buyPlatform": "brocante", "redFlags": ["prix_bas", "stock_photo"], "sellFeeRule": {"pct": 0, "fixed": 0}, "rules": {"targetMargin": 0.3, "minProfit": 15, "minRoi": 0.25, "maxDays": 30}}, "expect": {"verdict": "passer", "maxPrice": 70, "score": 4.5, "profit": 95, "protection": 0, "estDays": 21}}, {"input": {"price": 15, "avg": 40, "low": 30, "buyPlatform": "brocante", "liquidity": "eleve", "sellFeeRule": {"pct": 13, "fixed": 0.3}, "packaging": 0.5, "rules": {"targetMargin": 0.3, "minProfit": 15, "minRoi": 0.25, "maxDays": 30}, "days": {"value": 45, "source": "tes ventes en Jeux"}}, "expect": {"verdict": "negocier", "maxPrice": 19, "score": 8, "profit": 19, "protection": 0, "estDays": 45}}];

test('verdict, prix max et score identiques au PC', () => {
  for (const { input, expect } of CASES) {
    const r = analyzeListing(input);
    assert.deepEqual({ verdict: r.verdict, maxPrice: r.maxPrice, score: r.score, profit: r.realistic.profit, protection: r.protection, estDays: r.estDays }, expect, JSON.stringify(input));
  }
});

test('incomplet sans prix de revente ou sans prix demandé', () => {
  assert.equal(analyzeListing({ price: 10 }).complete, false);
  assert.equal(analyzeListing({ avg: 50 }).complete, false);
});

test('message de négociation au prix cible', () => {
  const r = analyzeListing(CASES[1].input);
  const n = narrative(r, { brand: 'Nintendo', model: 'Game Boy Color' });
  assert.match(n.message, /Nintendo Game Boy Color/);
  assert.match(n.message, /29,5 €/);
  assert.equal(n.family, 'electronique');
});
