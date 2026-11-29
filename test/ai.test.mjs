// Analyse photo : coûts, plafond, lecture de la réponse et appel à l'API (client simulé, aucun appel réseau).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as AI from '../js/ai.js';

const IMG = 'data:image/jpeg;base64,' + 'A'.repeat(200);
const ANSWER = JSON.stringify({
  produit: { marque: 'Nintendo', modele: 'Game Boy Color', reference: 'CGB-001', taille: null, coloris: 'Violet', annee: '1998', categorie: 'Jeux vidéo' },
  etat: { defauts: ['rayures', 'inconnu'], signaux: [], risque_contrefacon: 'Faible', observations: 'Écran rayé, coque d\'origine.' },
  marche: { prix_bas: 45, prix_moyen: '60 €', prix_haut: 75, liquidite: 'élevé', saisonnalite: 'Noël', confiance: 'moyenne' },
  points_forts: ['Console recherchée'], vigilance: ['Tester le son'], questions: ['Fonctionne avec piles ?'],
});
function fakeClient(responses, calls) {
  return () => ({
    beta: { messages: { create: async (params, opts) => { calls.push({ params: structuredClone(params), opts }); const r = responses.shift(); if (r instanceof Error) throw r; return r; } } },
    models: { retrieve: async () => ({ id: 'x' }) },
  });
}
const ok = (text, extra = {}) => ({ model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text }], usage: { input_tokens: 5000, output_tokens: 2000 }, ...extra });

test('coût estimé et coût réel', () => {
  const e = AI.estimate('claude-opus-5-5', { images: 3, chars: 300 });
  assert.ok(e.eur > 0.04 && e.eur < 0.1, String(e.eur));
  assert.ok(AI.estimate('claude-haiku-5-5').eur < 0.005);
  assert.ok(AI.estimate('claude-opus-5-5', { web: true }).eur > e.eur * 2);
  assert.deepEqual(AI.costOf('claude-opus-5-5', { input_tokens: 1e6, output_tokens: 0 }), { usd: 4, eur: 3.68 });
  assert.equal(AI.costOf('claude-opus-5-5', { input_tokens: 0, output_tokens: 0, web_search_requests: 2 }).usd, 0.02);
});

test('dépense du mois : cumul et remise à zéro le mois suivant', () => {
  const nov = new Date('2026-11-29T10:00:00Z'), dec = new Date('2026-12-02T10:00:00Z');
  let u = AI.addUsage(undefined, 0.07, nov);
  u = AI.addUsage(u, 0.05, nov);
  assert.deepEqual(AI.usageOf(u, nov), { month: '2026-11', eur: 0.12, n: 2 });
  assert.deepEqual(AI.usageOf(u, dec), { month: '2026-12', eur: 0, n: 0 });
});

test('clé : format et masquage', () => {
  assert.ok(AI.KEY_RE.test('sk-ant-api03-' + 'a'.repeat(30)));
  assert.ok(!AI.KEY_RE.test('sk-proj-abc'));
  const m = AI.maskKey('sk-ant-api03-abcdefghijklmnopqrstuvwxyz1234');
  assert.ok(!m.includes('mnopqrstuv') && m.endsWith('1234'));
});

test('réponse normalisée et niveau de vente appliqué', () => {
  const r = AI.applyLevel('soigne', AI.normalize(AI.extractJson('```json\n' + ANSWER + '\n```')));
  assert.equal(r.product.brand, 'Nintendo');
  assert.deepEqual(r.defects, ['rayures']);
  assert.equal(r.risk, 'faible');
  assert.equal(r.liquidity, 'eleve');
  assert.deepEqual(r.raw, { low: 45, avg: 60, high: 75 });
  assert.deepEqual([r.low, r.avg, r.high], [50, 66, 83]);
  assert.throws(() => AI.extractJson('pas de json'), /illisible/);
});

test('analyse : photos, consignes, repli serveur, sans recherche web par défaut', async () => {
  const calls = [];
  const out = await AI.analyze({ key: 'sk-ant-x', images: [IMG, IMG, IMG, IMG], price: 12, note: 'Game Boy violette', platform: 'Brocante', level: 'standard' },
    { makeClient: fakeClient([ok(ANSWER)], calls) });
  assert.equal(calls.length, 1);
  const p = calls[0].params;
  assert.equal(p.model, 'claude-opus-5-5');
  assert.equal(p.messages[0].content.filter((c) => c.type === 'image').length, 3);
  assert.equal(p.messages[0].content[0].source.media_type, 'image/jpeg');
  assert.match(p.messages[0].content.at(-1).text, /Prix demandé : 12 €/);
  assert.equal(p.tools, undefined);
  assert.deepEqual(p.betas, ['server-side-fallback-2026-07-01']);
  assert.equal(p.fallbacks, 'default');
  assert.deepEqual(p.output_config, { effort: 'medium' });
  assert.equal(out.result.avg, 60);
  assert.ok(out.cost.eur > 0);
});

test('analyse avec recherche web : pause_turn relancée, coût des recherches compté', async () => {
  const calls = [];
  const paused = { stop_reason: 'pause_turn', content: [{ type: 'server_tool_use', id: 's1', name: 'web_search', input: {} }], usage: { input_tokens: 3000, output_tokens: 100, server_tool_use: { web_search_requests: 2 } } };
  const out = await AI.analyze({ key: 'k', model: 'claude-haiku-5-5', web: true, images: [IMG] }, { makeClient: fakeClient([paused, ok(ANSWER)], calls) });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].params.tools[0].type, 'web_search_20260209');
  assert.equal(calls[0].params.fallbacks, undefined); // Haiku : pas de repli serveur
  assert.equal(calls[1].params.messages.length, 2);
  assert.equal(out.cost.searches, 2);
});

test('erreurs : sans clé, sans photo, refus et réponse illisible (coût quand même compté)', async () => {
  await assert.rejects(AI.analyze({ images: [IMG] }, { makeClient: fakeClient([], []) }), /clé API/);
  await assert.rejects(AI.analyze({ key: 'k', images: [] }, { makeClient: fakeClient([], []) }), /photo/);
  await assert.rejects(AI.analyze({ key: 'k', images: [IMG] }, { makeClient: fakeClient([ok('', { stop_reason: 'refusal' })], []) }), (e) => /refusé/.test(e.message) && e.cost.eur > 0);
  await assert.rejects(AI.analyze({ key: 'k', images: [IMG] }, { makeClient: fakeClient([ok('bla')], []) }), (e) => /illisible/.test(e.message) && e.cost.eur > 0);
});

test('tes ventes proches et délai par catégorie', () => {
  const items = [1, 2, 3].map((id) => ({ id, name: 'Game Boy Color', brand: 'Nintendo', category: 'Jeux vidéo', purchase_price: 10, purchase_date: '2026-10-01' }));
  const sales = items.map((i, k) => ({ id: k + 1, item_id: i.id, sale_price: 55 + k, sale_date: `2026-10-${11 + k * 5}`, status: 'normale', platform: 'vinted' }));
  const past = AI.pastSales(sales, items, 'Game boy nintendo violette');
  assert.equal(past.count, 3);
  assert.match(past.text, /vendu 57 €/);
  assert.equal(AI.pastSales(sales, items, '').count, 0);
  assert.deepEqual(AI.categoryDays(sales, items, 'jeux video'), { value: 15, source: 'tes ventes en jeux video', n: 3 });
  assert.equal(AI.categoryDays(sales.slice(0, 2), items, 'Jeux vidéo'), null);
});
