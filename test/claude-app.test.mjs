// Analyse avec l'abonnement Claude : demande préparée et lecture de la réponse copiée depuis l'app Claude.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt, parseReply } from '../js/claude-app.js';
import { analyzeListing } from '../js/rules.js';

const RULES = { targetMargin: 0.3, minProfit: 15, minRoi: 0.25, maxDays: 30 };

test('la demande contient le prix, tes règles et la ligne à recopier', () => {
  const t = buildPrompt({ price: 12, place: 'brocante', note: 'Game Boy violette', sellPlatform: 'Vinted', fees: { pct: 0, fixed: 0 }, packaging: 0.5, rules: RULES, past: 'Ventes réelles : - Game Boy vendu 55 €', photos: 2 });
  assert.match(t, /Prix demandé : 12 €/);
  assert.match(t, /2 photos jointes/);
  assert.match(t, /marge nette ≥ 30 %, bénéfice net ≥ 15 €, ROI ≥ 25 %, vente en 30 jours/);
  assert.match(t, /frais vendeur 0 €, emballage 0,5 €/);
  assert.match(t, /Game Boy vendu 55 €/);
  assert.match(t, /RESELLQ \| produit: <marque modèle>/);
  assert.equal(parseReply(t), null, 'la demande elle-même ne doit pas être lue comme une réponse');
});

test('lit la réponse de Claude, même avec mise en forme et espaces', () => {
  const reply = `**VERDICT : 🟢 ACHETER**\nPrix max : 40 €\n\n**RESELLQ | produit: Nintendo Game Boy Color | categorie: Jeux vidéo | rapide: 45 € | moyen: 1 060,50 € | patient: 75 | liquidite: élevée | risque: faible | confiance: moyenne**`;
  const r = parseReply(reply);
  assert.equal(r.product.model, 'Nintendo Game Boy Color');
  assert.equal(r.product.category, 'Jeux vidéo');
  assert.deepEqual([r.low, r.avg, r.high], [45, 1060.5, 75]);
  assert.equal(r.liquidity, 'eleve');
  assert.equal(r.risk, 'faible');
  assert.equal(r.confidence, 'moyenne');
  assert.equal(r.via, 'abonnement');
});

test('sans ligne RESELLQ ou sans prix : rien', () => {
  assert.equal(parseReply('VERDICT : ACHETER, revente 60 €'), null);
  assert.equal(parseReply('RESELLQ | produit: X | moyen: ?'), null);
});

test('le verdict se calcule avec les prix lus', () => {
  const r = parseReply('RESELLQ | produit: Game Boy | categorie: Jeux | rapide: 45 | moyen: 60 | patient: 75 | liquidite: eleve | risque: faible | confiance: haute');
  const v = analyzeListing({ price: 12, low: r.low, avg: r.avg, high: r.high, liquidity: r.liquidity, risk: r.risk, packaging: 0.5, sellFeeRule: { pct: 0, fixed: 0 }, rules: RULES });
  assert.equal(v.verdict, 'acheter');
  assert.equal(v.maxPrice, 41.5);
});
