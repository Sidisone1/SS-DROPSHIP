// Parcours S2 (US-CAT-06) : un administrateur gère le catalogue dans le back-office, puis le produit apparaît dans l'API client.
// Prérequis : base neuve, API, back-office sur 3002, administrateur créé par script (voir README). Navigateur : playwright,
// ou playwright-core avec CHROME=/chemin/vers/chrome.
const { chromium } = (() => {
  try {
    return require('playwright');
  } catch {
    return require('playwright-core');
  }
})();
const crypto = require('crypto');
const A = 'http://localhost:3002';
const API = process.env.API_URL ?? 'http://localhost:3000/v1';
const EMAIL = 'admin@ssdropship.test';
const MDP = 'Admin-tres-solide-2027';
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32(t) { let bits = 0, v = 0; const o = []; for (const c of t.replace(/\s/g, '')) { v = (v << 5) | ALPHA.indexOf(c); bits += 5; if (bits >= 8) { o.push((v >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(o); }
function totp(secret, decalage = 0) { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + decalage)); const h = crypto.createHmac('sha1', b32(secret)).update(b).digest(); const off = h[h.length - 1] & 15; return String((h.readUInt32BE(off) & 0x7fffffff) % 1e6).padStart(6, '0'); }
const capture = (p, nom) => p.screenshot({ path: `${process.env.CAPTURES ?? '.'}/${nom}.png`, fullPage: true });

(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
  const ok = (m) => console.log('✓ ' + m);
  const connexion = async (code) => {
    await p.goto(A + '/');
    await p.fill('[name=email]', EMAIL);
    await p.fill('[name=motDePasse]', MDP);
    if (code) await p.fill('[name=codeMfa]', code);
    await p.click('button[type=submit]');
  };
  const envoyer = async () => {
    await p.click('section.bloc button[type=submit]');
    await p.locator('section.bloc .info, section.bloc .alerte').first().waitFor();
    return p.locator('section.bloc .info, section.bloc .alerte').first().innerText();
  };

  // Connexion avec activation de la double authentification (déjà couverte par le parcours S1).
  await connexion();
  await p.waitForURL(/\/mfa$/);
  const secret = (await p.locator('.secret').innerText()).trim();
  await p.fill('[name=code]', totp(secret));
  await p.click('button[type=submit]');
  await p.waitForURL(/\/\?mfa=1/);
  await connexion(totp(secret, 1));
  await p.waitForURL(/tableau-de-bord/);
  await p.click('nav >> text=Catalogue');
  await p.waitForURL(/\/catalogue\/produits/);
  ok('menu « Catalogue » → produits ; création bloquée sans catégorie ni fournisseur');
  await p.locator('text=Créez d’abord au moins une catégorie et un fournisseur.').waitFor();

  await p.click('.onglets >> text=Catégories');
  await p.fill('section.bloc [name=slug]', 'reseau');
  await p.fill('section.bloc [name=cleLibelle]', 'categories.reseau');
  ok('catégorie : ' + (await envoyer()));
  await p.reload();
  await p.fill('section.bloc [name=slug]', 'reseau');
  await p.fill('section.bloc [name=cleLibelle]', 'doublon');
  ok('slug en double : ' + (await envoyer()));
  await capture(p, 's2-admin-categories');

  await p.click('.onglets >> text=Fournisseurs');
  await p.fill('section.bloc [name=nom]', 'Shenzhen Net Co');
  await p.fill('section.bloc [name=paysOrigine]', 'cn');
  await p.fill('section.bloc [name=categories]', 'reseau');
  await p.fill('section.bloc [name=delaiMoyenJours]', '12');
  await p.fill('section.bloc [name=contactInterne]', 'whatsapp : +86 000 0000');
  ok('fournisseur : ' + (await envoyer()));

  await p.click('.onglets >> text=Produits');
  await p.fill('section.bloc [name=titre]', 'Routeur Wi-Fi 6');
  await p.fill('section.bloc [name=prixIndicatif]', '45 000');
  await p.check('section.bloc [name=misEnAvant]');
  ok('produit : ' + (await envoyer()));
  await p.reload();
  await p.click('tr:has-text("Routeur Wi-Fi 6") >> button:has-text("Valider")');
  await p.locator('.alerte').waitFor();
  ok('valider le produit avant son fournisseur → ' + (await p.locator('.alerte').innerText()));
  await capture(p, 's2-admin-produits-refus');

  await p.click('.onglets >> text=Fournisseurs');
  await p.click('tr:has-text("Shenzhen Net Co") >> button:has-text("Valider")');
  await p.locator('tr:has-text("Shenzhen Net Co") .badge-valide').waitFor();
  ok('fournisseur validé');
  await p.click('.onglets >> text=Produits');
  await p.click('tr:has-text("Routeur Wi-Fi 6") >> button:has-text("Valider")');
  await p.locator('tr:has-text("Routeur Wi-Fi 6") td:nth-child(5) .badge-valide').waitFor();
  ok('produit validé');
  await capture(p, 's2-admin-produits');

  const publics = await (await fetch(`${API}/produits?q=routeur`)).json();
  if (publics.elements.length !== 1 || JSON.stringify(publics).includes('whatsapp')) throw new Error('API client incohérente');
  ok(`API client : 1 produit visible, ${publics.elements[0].mentionPrix}, sans coordonnées internes`);

  await p.click('text=Routeur Wi-Fi 6');
  await p.waitForURL(/\/catalogue\/produits\/[^/?]+$/);
  await p.fill('section.bloc [name=titre]', 'Routeur Wi-Fi 6 AX3000');
  ok('modification : ' + (await envoyer()));
  await p.locator('h1:has-text("Routeur Wi-Fi 6 AX3000")').waitFor({ timeout: 5000 });
  ok('page de détail rafraîchie avec le nouveau titre');
  await capture(p, 's2-admin-produit-edition');
  await p.click('.ligne-etat >> button:has-text("Masquer")');
  await p.waitForURL(/\/catalogue\/produits$/);
  const apres = await (await fetch(`${API}/produits`)).json();
  if (apres.elements.length !== 0) throw new Error('produit masqué encore visible');
  ok('produit masqué → plus visible côté client');
  await p.click('tr:has-text("Routeur Wi-Fi 6 AX3000") >> button:has-text("Valider")');
  await p.locator('tr:has-text("Routeur Wi-Fi 6 AX3000") td:nth-child(5) .badge-valide').waitFor();
  ok('produit revalidé → de nouveau visible (pour le parcours du site)');
  await b.close();
})().catch((e) => {
  console.error('✗', e.message);
  process.exit(1);
});
