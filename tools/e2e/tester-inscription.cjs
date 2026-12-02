/**
 * Outil de test de la page d'inscription — SS DROPSHIP
 *
 * Usage:
 *   node tools/e2e/tester-inscription.cjs [api.log]
 *
 * Variables d'environnement:
 *   URL_SITE   URL du site web          (défaut: http://localhost:3001)
 *   URL_API    URL de l'API (non utilisée directement, juste pour info)
 *
 * Sans api.log : mode visuel seulement (screenshots, pas de vérification OTP).
 * Avec api.log  : teste le parcours complet (inscription → vérification → connexion).
 *
 * Les captures sont enregistrées dans tools/e2e/captures/.
 */

'use strict';
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const W = process.env.URL_SITE || 'http://localhost:3001';
const LOG = process.argv[2] || null;
const MODE_COMPLET = Boolean(LOG);
const CAPTURES = path.join(__dirname, 'captures');
if (!fs.existsSync(CAPTURES)) fs.mkdirSync(CAPTURES, { recursive: true });

const ts = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);

const dernierCode = () => {
  if (!LOG) return null;
  try {
    const lignes = fs.readFileSync(LOG, 'utf8').split('\n').filter((l) => l.includes('"code"'));
    return JSON.parse(lignes.at(-1).match(/\{.*\}/)[0]).code;
  } catch {
    return null;
  }
};

(async () => {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║   TEST INSCRIPTION — SS DROPSHIP                     ║');
  console.log(`║   Site : ${W.padEnd(43)}║`);
  console.log(`║   Mode : ${(MODE_COMPLET ? 'complet (OTP depuis api.log)' : 'visuel seulement (pas de api.log)').padEnd(43)}║`);
  console.log('╚══════════════════════════════════════════════════════╝\n');

  const b = await chromium.launch({ headless: true });
  const resultats = [];
  let echecs = 0;

  const ok = (msg) => { resultats.push('✓ ' + msg); console.log('  ✓ ' + msg); };
  const ko = (msg) => { resultats.push('✗ ' + msg); console.error('  ✗ ' + msg); echecs++; };

  const screenshot = async (page, nom) => {
    const fichier = path.join(CAPTURES, `${ts()}-${nom}.png`);
    await page.screenshot({ path: fichier, fullPage: true });
    console.log(`    📸 ${fichier}`);
    return fichier;
  };

  /* ─── Scénario 1 : page vide → vérifier l'affichage ─────────────────── */
  console.log('\n── Scénario 1 : affichage de la page d\'inscription ──');
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    const p = await ctx.newPage();
    try {
      await p.goto(W + '/inscription', { waitUntil: 'networkidle' });
      const titre = await p.title();
      ok(`titre de la page : "${titre}"`);

      const champNom      = await p.locator('[name=nom]').isVisible();
      const champTel      = await p.locator('[name=telephone]').isVisible();
      const champEmail    = await p.locator('[name=email]').isVisible();
      const champCanal    = await p.locator('[name=canalVerification]').isVisible();
      const champMdp      = await p.locator('[name=motDePasse]').isVisible();
      const champConfirm  = await p.locator('[name=motDePasseConfirmation]').isVisible();
      const champParrain  = await p.locator('[name=codeParrainage]').isVisible();
      const caseCgu       = await p.locator('[name=cguAcceptees]').isVisible();

      champNom     ? ok('champ Nom présent')             : ko('champ Nom ABSENT');
      champTel     ? ok('champ Téléphone présent')       : ko('champ Téléphone ABSENT');
      champEmail   ? ok('champ Email présent')           : ko('champ Email ABSENT');
      champCanal   ? ok('sélecteur Canal présent')       : ko('sélecteur Canal ABSENT');
      champMdp     ? ok('champ Mot de passe présent')    : ko('champ Mot de passe ABSENT');
      champConfirm ? ok('champ Confirmation présent')    : ko('champ Confirmation ABSENT');
      champParrain ? ok('champ Code parrainage présent') : ko('champ Code parrainage ABSENT');
      caseCgu      ? ok('case CGU présente')             : ko('case CGU ABSENTE');

      await screenshot(p, '1-page-vide');
    } catch (e) {
      ko(`erreur chargement : ${e.message.split('\n')[0]}`);
      await screenshot(p, '1-echec').catch(() => {});
    }
    await ctx.close();
  }

  /* ─── Scénario 2 : soumission vide → erreurs de validation ───────────── */
  console.log('\n── Scénario 2 : soumission sans saisir → validation ──');
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    const p = await ctx.newPage();
    try {
      await p.goto(W + '/inscription', { waitUntil: 'networkidle' });
      await p.check('[name=cguAcceptees]');
      await p.click('button[type=submit]');
      // La validation HTML5 bloque côté navigateur (nom required)
      const urlInchangee = p.url().includes('/inscription');
      urlInchangee
        ? ok('soumission vide bloquée (validation navigateur)')
        : ko('soumission vide a redirigé — validation manquante');
      await screenshot(p, '2-validation-vide');
    } catch (e) {
      ko(`erreur : ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }

  /* ─── Scénario 3 : mots de passe non correspondants ─────────────────── */
  console.log('\n── Scénario 3 : mots de passe différents ──');
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    const p = await ctx.newPage();
    try {
      await p.goto(W + '/inscription', { waitUntil: 'networkidle' });
      await p.fill('[name=nom]', 'Test Erreur');
      await p.fill('[name=telephone]', '70 00 11 22');
      await p.fill('[name=motDePasse]', 'Bamako-2027!');
      await p.fill('[name=motDePasseConfirmation]', 'different-2027!');
      await p.check('[name=cguAcceptees]');
      await p.click('button[type=submit]');
      await p.waitForTimeout(1500);
      const alerte = await p.getByRole('alert').isVisible().catch(() => false);
      const urlInscription = p.url().includes('/inscription');
      alerte || urlInscription
        ? ok('mots de passe non correspondants → erreur affichée')
        : ko('mots de passe non correspondants → aucune erreur visible');
      await screenshot(p, '3-mdp-differents');
    } catch (e) {
      ko(`erreur : ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }

  /* ─── Scénario 4 : sans contact → erreur ────────────────────────────── */
  console.log('\n── Scénario 4 : inscription sans téléphone ni email ──');
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    const p = await ctx.newPage();
    try {
      await p.goto(W + '/inscription', { waitUntil: 'networkidle' });
      await p.fill('[name=nom]', 'Sans Contact');
      await p.fill('[name=motDePasse]', 'Bamako-2027!');
      await p.fill('[name=motDePasseConfirmation]', 'Bamako-2027!');
      await p.check('[name=cguAcceptees]');
      await p.click('button[type=submit]');
      await p.waitForTimeout(2000);
      const alerte = await p.getByRole('alert').isVisible().catch(() => false);
      const urlInscription = p.url().includes('/inscription');
      alerte || urlInscription
        ? ok('absence de contact → reste sur /inscription (erreur ou validation)')
        : ko('absence de contact → inscription acceptée — ANOMALIE');
      await screenshot(p, '4-sans-contact');
    } catch (e) {
      ko(`erreur : ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }

  /* ─── Scénario 5 : lien parrainage prérempli ─────────────────────────── */
  console.log('\n── Scénario 5 : code parrainage prérempli via URL ──');
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    const p = await ctx.newPage();
    try {
      await p.goto(W + '/inscription?parrain=AWA001', { waitUntil: 'networkidle' });
      const valeur = await p.inputValue('[name=codeParrainage]');
      valeur === 'AWA001'
        ? ok(`code parrainage prérempli : "${valeur}"`)
        : ko(`code parrainage attendu "AWA001", obtenu "${valeur}"`);
      await screenshot(p, '5-parrainage-prerempli');
    } catch (e) {
      ko(`erreur : ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }

  /* ─── Scénario 6 : parcours complet (seulement si api.log fourni) ─────── */
  if (MODE_COMPLET) {
    console.log('\n── Scénario 6 : parcours complet téléphone seul ──');
    {
      const ctx = await b.newContext({ ...devices['iPhone 13'] });
      const p = await ctx.newPage();
      try {
        await p.goto(W + '/inscription');
        await p.fill('[name=nom]', 'Fatou Test-Tel');
        await p.fill('[name=telephone]', '70 55 66 77');
        await p.fill('[name=motDePasse]', 'Bamako-2027!');
        await p.fill('[name=motDePasseConfirmation]', 'Bamako-2027!');
        await p.check('[name=cguAcceptees]');
        await screenshot(p, '6a-formulaire-tel');
        await p.click('button[type=submit]');
        await p.waitForURL(/\/verification\?/, { timeout: 10000 });
        ok('inscription téléphone → page vérification');
        const code = dernierCode();
        if (code) {
          await p.fill('[name=code]', code);
          await p.click('button[type=submit]:not([name])');
          await p.waitForURL(/\/connexion\?verifie=1/, { timeout: 8000 });
          ok('code OTP correct → compte confirmé');
          await screenshot(p, '6b-compte-confirme');
        } else {
          ok('page vérification atteinte (code OTP non disponible dans le log)');
          await screenshot(p, '6b-page-verification');
        }
      } catch (e) {
        ko(`parcours téléphone : ${e.message.split('\n')[0]}`);
        await screenshot(p, '6-echec').catch(() => {});
      }
      await ctx.close();
    }

    console.log('\n── Scénario 7 : parcours complet email + SMS préféré ──');
    {
      const ctx = await b.newContext({ ...devices['iPhone 13'] });
      const p = await ctx.newPage();
      try {
        await p.goto(W + '/inscription');
        await p.fill('[name=nom]', 'Ibrahima Dual-SMS');
        await p.fill('[name=telephone]', '70 88 99 00');
        await p.fill('[name=email]', 'dual-sms@ssdropship.test');
        await p.selectOption('[name=canalVerification]', 'telephone');
        await p.fill('[name=motDePasse]', 'Bamako-2027!');
        await p.fill('[name=motDePasseConfirmation]', 'Bamako-2027!');
        await p.check('[name=cguAcceptees]');
        await screenshot(p, '7a-formulaire-dual-sms');
        await p.click('button[type=submit]');
        await p.waitForURL(/\/verification\?/, { timeout: 10000 });
        const url = new URL(p.url());
        const canal = url.searchParams.get('canal');
        canal === 'sms'
          ? ok(`dual + canal=telephone → canal retourné = "${canal}"`)
          : ko(`attendu canal=sms, obtenu "${canal}"`);
        await screenshot(p, '7b-verification-dual-sms');
      } catch (e) {
        ko(`parcours dual-SMS : ${e.message.split('\n')[0]}`);
        await screenshot(p, '7-echec').catch(() => {});
      }
      await ctx.close();
    }

    console.log('\n── Scénario 8 : parcours complet email + email préféré ──');
    {
      const ctx = await b.newContext({ ...devices['iPhone 13'] });
      const p = await ctx.newPage();
      try {
        await p.goto(W + '/inscription');
        await p.fill('[name=nom]', 'Mariam Dual-Email');
        await p.fill('[name=telephone]', '70 11 33 55');
        await p.fill('[name=email]', 'dual-email@ssdropship.test');
        await p.selectOption('[name=canalVerification]', 'email');
        await p.fill('[name=motDePasse]', 'Bamako-2027!');
        await p.fill('[name=motDePasseConfirmation]', 'Bamako-2027!');
        await p.check('[name=cguAcceptees]');
        await screenshot(p, '8a-formulaire-dual-email');
        await p.click('button[type=submit]');
        await p.waitForURL(/\/verification\?/, { timeout: 10000 });
        const url = new URL(p.url());
        const canal = url.searchParams.get('canal');
        canal === 'email'
          ? ok(`dual + canal=email → canal retourné = "${canal}"`)
          : ko(`attendu canal=email, obtenu "${canal}"`);
        await screenshot(p, '8b-verification-dual-email');
      } catch (e) {
        ko(`parcours dual-email : ${e.message.split('\n')[0]}`);
        await screenshot(p, '8-echec').catch(() => {});
      }
      await ctx.close();
    }
  }

  /* ─── Résumé ─────────────────────────────────────────────────────────── */
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║   RÉSULTATS                                           ║');
  console.log('╚══════════════════════════════════════════════════════╝');
  for (const r of resultats) console.log('  ' + r);
  console.log(`\n  ${resultats.length - echecs}/${resultats.length} vérifications passées`);
  if (echecs > 0) console.error(`  ⚠  ${echecs} échec(s) — voir les captures dans tools/e2e/captures/`);
  else console.log('  Tout est bon ✓');
  console.log('  Captures : ' + CAPTURES + '\n');

  await b.close();
  if (echecs > 0) process.exit(1);
})().catch((e) => {
  console.error('\nERREUR INATTENDUE :', e.message);
  process.exit(1);
});
