import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// L'en-tête (composant serveur asynchrone, lit les cookies) est remplacé par un équivalent synchrone.
vi.mock('../composants/EnTete', () => ({ EnTete: () => <header>SS DROPSHIP</header> }));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: unknown }) => (
    // biome-ignore lint/suspicious/noExplicitAny: maquette minimale de next/link pour le rendu serveur.
    <a href={href} {...(rest as any)}>
      {children as never}
    </a>
  ),
}));

const { default: Accueil } = await import('../app/page');
const { default: Inscription } = await import('../app/inscription/page');
const { default: CentreAide } = await import('../app/support/page');
const { AssistanceCompte, PiedDePage } = await import('../composants/Assistance');

describe('site client', () => {
  it("l'accueil présente les trois modes de commande (D-006) et le chat flottant", async () => {
    const html = renderToStaticMarkup(<Accueil />);
    expect(html).toContain('Commande directe');
    expect(html).toContain('Recherche de produit');
    expect(html).toContain('Recherche avec négociation');
    expect(html).toContain('Discuter avec le support');
    expect(html).toContain('href="/support#assistant"');
  });

  it('relie les quatre liens texte du pied de page au centre d’aide', () => {
    const aide = renderToStaticMarkup(<CentreAide />);
    const pied = renderToStaticMarkup(<PiedDePage />);
    expect(pied).not.toContain('<img');
    for (const id of ['centre-aide', 'assistant', 'faq', 'litiges-et-retours']) {
      expect(pied).toContain(`href="/support#${id}"`);
      expect(aide).toContain(`id="${id}"`);
    }
  });

  it('place Colis non identifié après Parrainage dans les raccourcis du compte', () => {
    const raccourcis = renderToStaticMarkup(<AssistanceCompte />);
    const routes = [...raccourcis.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(routes).toEqual(['/support', '/support#faq', '#parrainage', '/support#colis-non-identifie']);
    const aide = renderToStaticMarkup(<CentreAide />);
    expect(aide).toContain('id="colis-non-identifie"');
  });

  it("l'inscription contient le code de parrainage facultatif (D-005) et le Mali par défaut (D-021)", async () => {
    const html = renderToStaticMarkup(await Inscription({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('Code de parrainage (facultatif)');
    expect(html).toContain('name="codeParrainage"');
    expect(html).toMatch(/<option value="ML" selected="">Mali<\/option>/);
    expect(html).not.toContain('Ghana'); // pays fermé au lancement
  });

  it('le lien de parrainage partagé préremplit le code', async () => {
    const html = renderToStaticMarkup(await Inscription({ searchParams: Promise.resolve({ parrain: 'AWA7KQ' }) }));
    expect(html).toMatch(/name="codeParrainage"[^>]*value="AWA7KQ"/);
  });

  it('la feuille de style n’utilise que les variables de la charte, aucune couleur codée en dur', () => {
    const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/\b(yellow|gold|orange)\b/i);
  });
});
