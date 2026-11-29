const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { chromium, devices } = require('playwright');
// Test de bout en bout (Chromium, écran iPhone 13) : node test/e2e.cjs [dossier des captures]. Nécessite Playwright.
// L'API Anthropic est simulée : aucun appel réel, aucune clé réelle.
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p.replace('/resellq-mobile', ''));
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(d); });
}).listen(8765);
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'resellq-e2e-'));
const ANSWER = JSON.stringify({
  produit: { marque: 'Nintendo', modele: 'Game Boy Color', reference: 'CGB-001', taille: null, coloris: 'Violet', annee: '1998', categorie: 'Jeux vidéo' },
  etat: { defauts: ['rayures'], signaux: [], risque_contrefacon: 'faible', observations: 'Écran légèrement rayé, coque et cache piles d\'origine.' },
  marche: { prix_bas: 45, prix_moyen: 60, prix_haut: 75, liquidite: 'eleve', saisonnalite: 'Pic avant Noël', confiance: 'moyenne' },
  points_forts: ['Modèle recherché par les collectionneurs'], vigilance: ['Tester le son et les boutons'], questions: ['Le cache piles est-il présent ?'],
});
const fails = [];
const check = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) fails.push(m); };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  // Menu Partager de l'iPhone simulé : on garde ce qui serait envoyé à l'app Claude.
  await ctx.addInitScript(() => {
    window.__shared = null;
    navigator.canShare = (d) => !!d;
    navigator.share = async (d) => { window.__shared = { text: d.text, files: (d.files || []).map((f) => ({ name: f.name, type: f.type, size: f.size })) }; };
  });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('401')) errors.push(m.text()); });
  let apiReq = null, mode = 'ok';
  await ctx.route('https://api.anthropic.com/**', async (route) => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    if (r.url().includes('/v1/models/')) return route.fulfill({ status: mode === 'badkey' ? 401 : 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' },
      body: mode === 'badkey' ? '{"type":"error","error":{"type":"authentication_error","message":"invalid x-api-key"}}' : '{"id":"claude-opus-5-5","type":"model"}' });
    apiReq = { url: r.url(), headers: r.headers(), body: JSON.parse(r.postData()) };
    await new Promise((s) => setTimeout(s, 1500));
    route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: ANSWER }], usage: { input_tokens: 4800, output_tokens: 1900 } }) });
  });
  await page.goto('http://localhost:8765/resellq-mobile/');
  await page.waitForSelector('.btn.scan');
  await page.screenshot({ path: OUT + '/1-accueil.png' });
  await page.click('.btn.scan');
  await page.waitForSelector('#anCam');
  check(await page.locator('#anGo').count() === 0, 'sans clé API : pas de bouton payant, seulement « Envoyer à Claude »');
  await page.screenshot({ path: OUT + '/2-analyse-vide.png' });
  // ---- Parcours abonnement Claude (sans clé)
  const bigPhoto = async () => page.evaluate(() => { const c = document.createElement('canvas'); c.width = 3024; c.height = 4032; const g = c.getContext('2d');
    for (let i = 0; i < 400; i++) { g.fillStyle = `hsl(${i * 7},60%,50%)`; g.fillRect(Math.random() * 3024, Math.random() * 4032, 300, 300); } return c.toDataURL('image/jpeg', 0.95).split(',')[1]; });
  await page.evaluate(() => document.getElementById('anCam').click());
  await page.setInputFiles('#anPhotoInput', { name: 'IMG_0002.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(await bigPhoto(), 'base64') });
  await page.waitForSelector('.ph img');
  await page.fill('#anf [name=price]', '12');
  await page.click('#anClaude');
  await page.waitForTimeout(400);
  const shared = await page.evaluate(() => window.__shared);
  check(shared && shared.files.length === 1 && shared.files[0].type === 'image/jpeg' && shared.files[0].size < 300000, 'Envoyer à Claude : photo réduite partagée');
  check(shared && /Prix demandé : 12 €/.test(shared.text) && /RESELLQ \|/.test(shared.text), 'Envoyer à Claude : demande avec le prix et la ligne RESELLQ');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(clip === (shared && shared.text), 'demande aussi copiée dans le presse-papiers');
  await page.screenshot({ path: OUT + '/2b-envoye-a-claude.png' });
  await page.evaluate((t) => navigator.clipboard.writeText(t), 'Nintendo Game Boy Color, bon état.\n\nVERDICT : 🟢 ACHETER\n\nRESELLQ | produit: Nintendo Game Boy Color | categorie: Jeux vidéo | rapide: 45 | moyen: 60 | patient: 75 | liquidite: eleve | risque: faible | confiance: moyenne');
  await page.click('#anPaste');
  await page.waitForSelector('.vbox');
  check(/ACHETER/.test(await page.textContent('.vlabel')), 'réponse de Claude collée : verdict ACHETER calculé par ResellQ');
  check((await page.textContent('.ident')).includes('ton abonnement'), 'origine « ton abonnement » affichée');
  await page.screenshot({ path: OUT + '/2c-reponse-claude.png', fullPage: true });
  await page.click('#anNew');
  // Collage refusé ou vide : zone de texte de secours
  await page.fill('#anf [name=price]', '8');
  await page.evaluate(() => navigator.clipboard.writeText('rien'));
  await page.click('#anPaste');
  await page.waitForSelector('#pasteTxt');
  await page.fill('#pasteTxt', 'RESELLQ | produit: Lampe Pixar | categorie: Déco | rapide: 20 | moyen: 30 | patient: 40 | liquidite: moyen | risque: faible | confiance: faible');
  await page.click('#pasteGo');
  await page.waitForSelector('.vbox');
  check((await page.textContent('.ident')).includes('Lampe Pixar'), 'collage manuel de secours lu');
  await page.click('#anNew');
  // Réglages : clé
  await page.goto('http://localhost:8765/resellq-mobile/#/reglages');
  check((await page.textContent('#aiCard')).includes('ton abonnement'), 'réglages : l\'abonnement Claude est la voie par défaut, la clé API en option');
  await page.click('#aiCard details summary');
  await page.fill('#aiKey', 'sk-ant-api03-TESTKEY_abcdefghijklmnopqrstuvwxyz');
  await page.click('#aiSave');
  await page.waitForSelector('#aiTest');
  check((await page.textContent('#aiCard')).includes('sk-ant-api…wxyz'), 'clé masquée affichée');
  mode = 'badkey'; await page.click('#aiTest'); await page.waitForTimeout(800);
  check((await page.textContent('#toast')).includes('Clé API refusée'), 'test de clé refusée : message clair');
  mode = 'ok';
  await page.locator('#aiCard').screenshot({ path: OUT + '/3-reglages-ia.png' });
  // Sauvegarde : la clé ne doit pas y être
  const backup = await page.evaluate(async () => { const S = await import('./js/store.js'); return JSON.stringify(S.backup()); });
  check(!backup.includes('sk-ant'), 'clé absente de la sauvegarde JSON');
  check(backup.includes('deal_min_margin'), 'règles du verdict dans la sauvegarde (partagées avec le PC)');
  // Analyse
  await page.goto('http://localhost:8765/resellq-mobile/#/analyse');
  await page.waitForSelector('#anCam');
  await page.evaluate(() => document.getElementById('anCam').click());
  // Photo de 12 Mpx comme celle d'un iPhone (3024 x 4032), fabriquée sur place.
  const b64 = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 3024; c.height = 4032; const g = c.getContext('2d');
    for (let i = 0; i < 400; i++) { g.fillStyle = `hsl(${i * 7},60%,50%)`; g.fillRect(Math.random() * 3024, Math.random() * 4032, 300, 300); } return c.toDataURL('image/jpeg', 0.95).split(',')[1]; });
  await page.setInputFiles('#anPhotoInput', { name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') });
  await page.waitForSelector('.ph img');
  const dims = await page.evaluate(() => new Promise((r) => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight, document.querySelector('.ph img').src.length]); i.src = document.querySelector('.ph img').src; }));
  check(dims[0] === 768 && dims[1] === 1024, `photo réduite à ${dims[0]}x${dims[1]} (≈ ${Math.round(dims[2] * 0.75 / 1024)} Ko envoyés au lieu de ${Math.round(b64.length * 0.75 / 1024)} Ko)`);
  await page.fill('#anf [name=price]', '12');
  await page.click('#anGo');
  await page.waitForSelector('.aibusy');
  await page.screenshot({ path: OUT + '/4-analyse-en-cours.png' });
  await page.waitForSelector('.vbox', { timeout: 20000 });
  check(apiReq && apiReq.headers['anthropic-dangerous-direct-browser-access'] === 'true', 'en-tête d\'appel direct navigateur envoyé');
  check(apiReq && (apiReq.headers['authorization'] || '') === 'Bearer sk-ant-api03-TESTKEY_abcdefghijklmnopqrstuvwxyz' && new URL(apiReq.url).host === 'api.anthropic.com', 'clé envoyée uniquement à api.anthropic.com');
  check(apiReq && apiReq.body.model === 'claude-opus-5-5' && apiReq.body.messages[0].content[0].type === 'image', 'requête : modèle + photo');
  check(apiReq && apiReq.url.includes('beta=true') || (apiReq && (apiReq.headers['anthropic-beta'] || '').includes('server-side-fallback')), 'repli serveur activé');
  const vtxt = await page.textContent('.vbox');
  console.log('   verdict affiché :', vtxt.replace(/\s+/g, ' ').trim());
  check(/ACHETER/.test(vtxt), 'verdict ACHETER pour 12 € (revente moyenne 66 € niveau soigné)');
  check((await page.textContent('.ident')).includes('Game Boy Color'), 'objet identifié');
  await page.screenshot({ path: OUT + '/5-verdict.png', fullPage: true });
  // Prix demandé trop haut -> recalcul local
  await page.fill('#anf [name=price]', '60');
  await page.waitForTimeout(200);
  const v2 = await page.textContent('.vlabel');
  check(/NÉGOCIER|PASSER/.test(v2), 'recalcul immédiat sans IA quand le prix change (' + v2.trim() + ')');
  const usage = await page.evaluate(async () => { const S = await import('./js/store.js'); return S.db.meta.ai_usage; });
  check(usage && usage.n === 1 && usage.eur > 0, `dépense du mois enregistrée (${usage && usage.eur} €)`);
  // Je l'achète
  await page.click('#anBuy');
  await page.waitForSelector('#pf');
  check(await page.inputValue('#pf [name=name]') === 'Nintendo Game Boy Color', 'achat pré-rempli avec l\'objet identifié');
  await page.click('#pf button[type=submit]');
  await page.waitForTimeout(500);
  check(page.url().endsWith('#/stock'), 'achat ajouté, retour au stock');
  // Hors ligne : l'app s'ouvre, le verdict manuel marche
  await page.waitForTimeout(1000);
  await ctx.setOffline(true);
  await page.goto('http://localhost:8765/resellq-mobile/#/analyse').catch(() => {});
  await page.reload().catch(() => {});
  await page.waitForSelector('#anCam', { timeout: 8000 }).catch(() => {});
  check(await page.locator('#anCam').count() === 1, 'page Analyse ouverte hors ligne (cache de l\'app)');
  check(await page.locator('#anGo').isDisabled(), 'bouton IA désactivé hors ligne');
  await page.fill('#anf [name=price]', '8');
  await page.fill('#anp [name=avg]', '40');
  await page.waitForTimeout(200);
  check(await page.locator('.vbox').count() === 1, 'verdict calculé hors ligne avec prix saisi à la main');
  await page.screenshot({ path: OUT + '/6-hors-ligne.png', fullPage: true });
  check(!errors.length, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails.length ? `\n${fails.length} échec(s)` : `\nTout est OK (captures dans ${OUT})`);
  process.exit(fails.length ? 1 : 0);
})();
