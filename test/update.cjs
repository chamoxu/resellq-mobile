// Test : node test/update.cjs. Mise à jour : le serveur imite GitHub Pages (cache 10 min), puis publie une nouvelle version.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CUR = require('fs').readFileSync(path.join(ROOT, 'js/app.js'), 'utf8').match(/VERSION = '([\d.]+)'/)[1];
let NEW = false;
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => {
    if (e) { res.writeHead(404); return res.end(); }
    let body = d;
    if (NEW && p === '/sw.js') body = Buffer.from(d.toString().replace(`resellq-${CUR}`, "resellq-9.9.9"));
    if (NEW && p === '/js/app.js') body = Buffer.from(d.toString().replace(`VERSION = '${CUR}'`, "VERSION = '9.9.9'"));
    const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(p)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t, 'Cache-Control': 'max-age=600' }); res.end(body);
  });
}).listen(8766);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(devices['iPhone 13']); const page = await ctx.newPage();
  const ver = async () => page.evaluate(async () => (await import('./js/app.js')).VERSION);
  await page.goto('http://localhost:8766/#/reglages'); await page.waitForSelector('#aiCard');
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 10000 });
  await page.reload(); await page.waitForSelector('#aiCard');
  console.log('avant :', (await page.textContent('main')).match(/ResellQ mobile [\d.]+/)[0]);
  NEW = true;
  // L'utilisateur rouvre l'app (retour au premier plan) : vérification, installation, rechargement automatique.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(4000);
  await page.waitForSelector('#aiCard');
  const txt = (await page.textContent('main')).match(/ResellQ mobile [\d.]+/)[0];
  console.log('après un retour au premier plan :', txt, txt.includes('9.9.9') ? 'OK' : 'ÉCHEC');
  await b.close(); srv.close(); process.exit(txt.includes('9.9.9') ? 0 : 1);
})();
