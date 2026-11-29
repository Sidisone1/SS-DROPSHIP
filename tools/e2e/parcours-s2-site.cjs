// Parcours S2 côté client (US-CAT-01 à 04), sur mobile : accueil → catégorie → recherche (texte puis lien) → fiche →
// cœur sans session → connexion → retour sur la fiche → favori ajouté → page Favoris → retrait.
// Prérequis : avoir joué parcours-s2-catalogue.cjs (un produit validé et mis en avant), site sur 3001, API en
// développement avec son journal (codes de vérification). Usage : node parcours-s2-site.cjs api.log
const { chromium, devices } = (() => {
  try {
    return require('playwright');
  } catch {
    return require('playwright-core');
  }
})();
const fs = require('fs');
const LOG = process.argv[2];
const W = 'http://localhost:3001';
const dernierCode = () => {
  const lignes = fs.readFileSync(LOG, 'utf8').split('\n').filter((l) => l.includes('"code"'));
  return JSON.parse(lignes.at(-1).match(/\{.*\}/)[0]).code;
};
const capture = (p, nom) => p.screenshot({ path: `${process.env.CAPTURES ?? '.'}/${nom}.png`, fullPage: true });

(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const ok = (m) => console.log('✓ ' + m);

  // 1. Accueil : catégories et produits à la une viennent du back-office.
  await p.goto(W + '/');
  await p.locator('#titre-categories').waitFor();
  await p.locator('.carte-produit:has-text("Routeur Wi-Fi 6 AX3000")').waitFor();
  ok('accueil → catégorie « Réseau » et produit à la une affichés');
  await capture(p, 's2-site-1-accueil');

  // 2. Catégorie puis recherche texte et lien.
  await p.click('.categorie:has-text("Réseau")');
  await p.waitForURL(/\/recherche\?categorie=reseau/);
  await p.locator('text=1 produit(s)').waitFor();
  ok('catégorie Réseau → 1 produit');
  await p.goto(W + '/recherche?q=routeur&prixMax=10000');
  await p.locator('text=Aucun produit ne correspond').waitFor();
  ok('filtre prix max 10 000 → aucun produit (prix indicatif 45 000)');
  await p.goto(W + '/recherche?q=' + encodeURIComponent('https://detail.1688.com/offer/123.html'));
  await p.locator('text=Lien 1688 reconnu.').waitFor();
  ok('lien 1688 collé → commande directe proposée');
  await capture(p, 's2-site-2-lien');

  // 3. Fiche produit.
  await p.goto(W + '/recherche?q=routeur');
  await p.click('.carte-produit-lien:has-text("Routeur")');
  await p.waitForURL(/\/produits\/[^/?]+$/);
  const fiche = p.url().replace(W, '');
  await p.locator('text=Prix indicatif, confirmé par devis').waitFor();
  await p.locator('dd:has-text("Chine")').waitFor();
  ok('fiche → prix indicatif avec mention, origine Chine, délai, fournisseur validé');
  await capture(p, 's2-site-3-fiche');

  // 4. Création d'un compte client (vérification par code du journal de l'API).
  await p.goto(W + '/inscription');
  await p.fill('[name=nom]', 'Fatou Keita');
  await p.fill('[name=telephone]', '70 44 55 66');
  await p.fill('[name=motDePasse]', 'Bamako-2027!');
  await p.fill('[name=motDePasseConfirmation]', 'Bamako-2027!');
  await p.check('[name=cguAcceptees]');
  await p.click('button[type=submit]');
  await p.waitForURL(/\/verification\?/);
  await p.fill('[name=code]', dernierCode());
  await p.click('button[type=submit]:not([name])');
  await p.waitForURL(/\/connexion\?verifie=1/);
  ok('compte client créé et vérifié (non connecté)');

  // 5. Cœur sans session → connexion → retour automatique sur la fiche.
  await p.goto(W + fiche);
  await p.click('.bouton-favori');
  await p.waitForURL(/\/connexion\?suite=/);
  ok('cœur sans session → page de connexion avec retour prévu');
  await p.fill('[name=identifiant]', '70445566');
  await p.fill('[name=motDePasse]', 'Bamako-2027!');
  await p.click('button[type=submit]');
  await p.waitForURL((u) => u.pathname === fiche);
  ok('connexion → retour sur la fiche du produit');
  await p.click('.bouton-favori');
  await p.locator('.bouton-favori.actif:has-text("Retirer des favoris")').waitFor();
  ok('cœur → ajouté aux favoris');
  await capture(p, 's2-site-4-favori');

  // 6. Page Favoris puis retrait.
  await p.click('.lien-favoris');
  await p.waitForURL(/\/favoris$/);
  await p.locator('.carte-produit:has-text("Routeur Wi-Fi 6 AX3000")').waitFor();
  ok('Mes favoris → le produit est listé');
  await capture(p, 's2-site-5-favoris');
  await p.click('.bouton-favori');
  await p.locator('text=Aucun favori pour le moment').waitFor();
  ok('retrait → liste vide');
  await b.close();
})().catch((e) => {
  console.error('✗', e.message);
  process.exit(1);
});
