// NEXT doit être démarré sur 3001 ; aucun compte, service transport ou paiement nécessaire.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.SS_WEB_URL || 'http://127.0.0.1:3001';

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_BIN ? { executablePath: process.env.CHROMIUM_BIN } : {});
  try {
    for (const width of [320, 390, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const erreurs = [];
      page.on('pageerror', (error) => erreurs.push(error.message));
      await page.goto(url);
      await page.getByRole('link', { name: /Fret et calcul du transport/ }).click();
      await page.waitForURL('**/fret');
      const images = page.locator('main img');
      assert.equal(await images.count(), 2);
      for (const image of await images.all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate((img) => img.decode());
        assert.match(await image.getAttribute('src'), /\/icones\/bogolan-moderne\//);
      }
      const grid = await page.locator('.fret-champs').first().evaluate((el) => getComputedStyle(el).gridTemplateColumns);
      assert.equal(grid.split(' ').length, width >= 600 ? 2 : 1);
      const gridMain = await page.locator('.fret-disposition').evaluate((el) => getComputedStyle(el).gridTemplateColumns);
      assert.equal(gridMain.split(' ').length, width >= 1000 ? 2 : 1);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

      const calculer = page.getByRole('button', { name: 'Calculer le poids et le volume' });
      await calculer.click();
      assert.equal(await page.getByText('25 kg', { exact: true }).count(), 0);
      for (const [label, value] of Object.entries({
        'Pays de départ': 'Chine', 'Pays de destination': 'Mali', 'Nombre de colis': '2',
        'Poids par colis (kg)': '12.5', 'Longueur par colis (cm)': '50',
        'Largeur par colis (cm)': '40', 'Hauteur par colis (cm)': '30',
      })) await page.getByLabel(label, { exact: true }).fill(value);
      await page.locator('select[name=transporteur]').selectOption({ label: 'DHL' });
      await calculer.click();
      await page.getByText('25 kg', { exact: true }).waitFor();
      await page.getByText('0,12 m³', { exact: true }).waitFor();
      await page.getByText(/DHL · 2 × Carton/).waitFor();
      await page.getByText(/le transporteur détermine le poids facturable/).waitFor();
      await page.locator('select[name=mode]').selectOption('bateau');
      assert.equal(await page.getByText('25 kg', { exact: true }).count(), 0);
      await calculer.click();
      await page.getByText(/le volume en m³/).waitFor();
      await page.getByText('0,12 m³', { exact: true }).waitFor();
      await page.getByText(/Aucun tarif n’est affiché/).waitFor();
      await page.getByRole('link', { name: 'Retour à l’accueil' }).click();
      await page.getByRole('link', { name: /Fret et calcul du transport/ }).waitFor();
      assert.deepEqual(erreurs, []);
      console.log(`Fret : ${width}px OK`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((erreur) => {
  console.error(erreur);
  process.exitCode = 1;
});
