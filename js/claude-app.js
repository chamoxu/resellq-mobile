// Analyse avec l'abonnement Claude (app Claude de l'iPhone), sans clé API ni coût en plus.
// ResellQ prépare la demande (tes règles, le prix demandé, tes ventes proches) et l'envoie avec les photos par le menu Partager.
// Claude répond dans son app ; tu copies sa réponse et ResellQ en lit la dernière ligne « RESELLQ | … » pour calculer le verdict.
// Rien ne passe par un serveur de ResellQ : c'est toi qui fais le lien entre les deux apps.

const n2 = (x) => String(Math.round(Number(x) * 100) / 100).replace('.', ',');

/**
 * Texte envoyé à Claude. opts : { price, place, note, sellPlatform, fees {pct, fixed}, packaging, rules {targetMargin, minProfit, minRoi, maxDays}, past, photos }
 */
export function buildPrompt(opts) {
  const r = opts.rules;
  const fees = opts.fees || { pct: 0, fixed: 0 };
  const feeTxt = Number(fees.pct) || Number(fees.fixed) ? `${n2(fees.pct)} % du prix + ${n2(fees.fixed)} €` : '0 €';
  return [
    `Analyse d'achat-revente. Je suis en ${opts.place || 'brocante'}${opts.photos ? `, ${opts.photos} photo${opts.photos > 1 ? 's' : ''} jointe${opts.photos > 1 ? 's' : ''}` : ''}.`,
    opts.price ? `Prix demandé : ${n2(opts.price)} €.` : 'Prix demandé : pas encore connu.',
    opts.note ? `Ce que je sais : ${String(opts.note).slice(0, 800)}` : '',
    `Je revends sur ${opts.sellPlatform || 'Vinted'} (frais vendeur ${feeTxt}, emballage ${n2(opts.packaging || 0)} €). Mes annonces sont soignées.`,
    '',
    'Réponds en français, court, lisible sur téléphone :',
    '1. Identifie l\'objet (marque, modèle exact, référence, taille, année) grâce aux photos et étiquettes. Si tu n\'es pas sûr, dis-le.',
    '2. État, défauts visibles, risque de contrefaçon (faible, moyen ou élevé).',
    '3. Prix de revente en France pour une annonce soignée : rapide (vendu en moins de 7 jours), moyen (2 à 4 semaines), patient. Ne sous-estime pas par prudence ; le prix demandé n\'est pas le prix du marché. Dis si tes prix viennent de ventes réelles trouvées en ligne ou de tes connaissances.',
    `4. Verdict ACHETER, NÉGOCIER ou PASSER avec mes règles : marge nette ≥ ${Math.round(r.targetMargin * 100)} %, bénéfice net ≥ ${n2(r.minProfit)} €, ROI ≥ ${Math.round(r.minRoi * 100)} %, vente en ${r.maxDays} jours au plus. Donne le prix d'achat maximum, et si c'est NÉGOCIER, une phrase à dire au vendeur, à l'oral.`,
    '5. Questions à poser au vendeur (3 au plus).',
    opts.past ? `\n${opts.past}` : '',
    '',
    'Termine OBLIGATOIREMENT par cette ligne, seule, sans mise en forme, avec des nombres en euros :',
    'RESELLQ | produit: <marque modèle> | categorie: <catégorie> | rapide: <prix> | moyen: <prix> | patient: <prix> | liquidite: <eleve, moyen ou faible> | risque: <faible, moyen ou eleve> | confiance: <faible, moyenne ou haute>',
  ].filter((l) => l !== '').join('\n').replace(/\n{3,}/g, '\n\n');
}

const plain = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const price = (v) => {
  const m = /(\d+(?:[   ]\d{3})*(?:[.,]\d+)?)/.exec(String(v || ''));
  if (!m) return null;
  const n = Number(m[1].replace(/[   ]/g, '').replace(',', '.'));
  return n > 0 && n < 100000 ? Math.round(n * 100) / 100 : null;
};
const oneOf = (v, allowed) => { const p = plain(v).replace(/[^a-z]/g, ''); return allowed.find((a) => p.startsWith(a)) || ''; };

/**
 * Lit la réponse copiée depuis l'app Claude. Renvoie null si la ligne « RESELLQ | … » est absente ou sans prix.
 * Résultat au même format que l'IA en ligne (js/ai.js normalize), pour réutiliser l'affichage et le verdict.
 */
export function parseReply(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/[*_`>]/g, '').trim());
  const line = [...lines].reverse().find((l) => /^\W*RESELLQ\b/i.test(l) && l.includes('|'));
  if (!line) return null;
  const f = {};
  for (const part of line.split('|').slice(1)) {
    const i = part.indexOf(':');
    if (i > 0) f[plain(part.slice(0, i)).replace(/[^a-z]/g, '')] = part.slice(i + 1).trim();
  }
  const low = price(f.rapide ?? f.bas), avg = price(f.moyen), high = price(f.patient ?? f.haut);
  if (!avg && !low && !high) return null;
  const name = (f.produit || '').replace(/^<|>$/g, '').trim();
  return {
    product: { brand: '', model: name.slice(0, 160), reference: '', size: '', color: '', year: '', category: (f.categorie || '').replace(/^<|>$/g, '').slice(0, 60) },
    defects: [], redFlags: [],
    risk: oneOf(f.risque, ['faible', 'moyen', 'eleve']),
    observations: '',
    low, avg: avg || low || high, high,
    liquidity: oneOf(f.liquidite, ['eleve', 'moyen', 'faible']),
    seasonality: '', confidence: oneOf(f.confiance, ['faible', 'moyenne', 'haute']) || 'moyenne',
    strengths: [], warnings: [], questions: [], sources: [],
    raw: { low, avg, high }, bonus: 0, level: '', via: 'abonnement',
  };
}

/** Photos (data URL JPEG) en fichiers, pour le menu Partager. */
export function photoFiles(dataUrls) {
  return dataUrls.map((d, i) => {
    const bin = atob(d.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    return new File([bytes], `brocante-${i + 1}.jpg`, { type: 'image/jpeg' });
  });
}
