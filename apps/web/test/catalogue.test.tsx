import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  afficherPrix,
  analyserRecherche,
  libelleCategorie,
  nomPays,
  parametresRecherche,
  type ProduitPublic,
  variantesListe,
} from '../lib/catalogue';

vi.mock('../composants/EnTete', () => ({ EnTete: () => <header>SS DROPSHIP</header> }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: unknown }) => (
    // biome-ignore lint/suspicious/noExplicitAny: maquette minimale de next/link pour le rendu serveur.
    <a href={href} {...(rest as any)}>
      {children as never}
    </a>
  ),
}));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));

const produit = (champs: Partial<ProduitPublic> = {}): ProduitPublic => ({
  id: 'p1',
  titre: 'Routeur Wi-Fi 6',
  description: '',
  categorie: { id: 'c1', slug: 'reseau', libelle: 'categories.reseau' },
  medias: [],
  variantes: ['Blanc'],
  prixIndicatif: { valeur: 45_000, devise: 'XOF' },
  mentionPrix: 'Prix indicatif, confirmé par devis',
  origine: 'CN',
  delaiEstimeJours: 12,
  fournisseur: { id: 'f1', nom: 'Shenzhen Net Co', paysOrigine: 'CN' },
  misEnAvant: true,
  ...champs,
});

/** Simule l'API : chaque chemin renvoie la réponse donnée. */
function api(routes: Record<string, { statut?: number; corps: unknown }>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const chemin = new URL(url).pathname.replace(/^\/v1/, '') + new URL(url).search;
      const r = routes[chemin] ?? { statut: 404, corps: { code: 'introuvable' } };
      return new Response(JSON.stringify(r.corps), { status: r.statut ?? 200 });
    }),
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('catalogue site : règles pures', () => {
  it('reconnaît un lien autorisé, refuse un autre site, cherche un texte', () => {
    expect(analyserRecherche('https://detail.1688.com/offer/1.html')).toMatchObject({ type: 'lien', site: '1688' });
    expect(analyserRecherche('www.trendyol.com/x')).toMatchObject({ type: 'lien', site: 'Trendyol' });
    expect(analyserRecherche('https://exemple.com/produit').type).toBe('lienRefuse');
    expect(analyserRecherche('  routeur ')).toEqual({ type: 'texte', terme: 'routeur' });
    expect(analyserRecherche('')).toEqual({ type: 'vide' });
  });

  it('filtres envoyés à l’API : entiers seulement, min > max ignoré', () => {
    expect(parametresRecherche({ q: 'x', prixMin: '10 000', prixMax: 'abc' }).toString()).toBe('q=x&prixMin=10000');
    expect(parametresRecherche({ prixMin: '9', prixMax: '1' }).toString()).toBe('');
    expect(parametresRecherche({ categorie: 'Réseau !' }).toString()).toBe('');
  });

  it('libellés, prix et pays', () => {
    expect(libelleCategorie({ slug: 'reseau', libelle: 'categories.reseau' })).toBe('Réseau');
    expect(libelleCategorie({ slug: 'objets-maison', libelle: 'cle.inconnue' })).toBe('Objets maison');
    expect(afficherPrix({ valeur: 45_000, devise: 'XOF' })).toBe('45 000 FCFA');
    expect(afficherPrix(null)).toBe('Prix sur devis');
    expect(nomPays('CN')).toBe('Chine');
    expect(variantesListe(['Blanc', 3, ''])).toEqual(['Blanc']);
  });
});

describe('catalogue site : pages', () => {
  it('accueil : catégories et produits à la une issus de l’API', async () => {
    api({
      '/categories': { corps: [{ id: 'c1', slug: 'reseau', libelle: 'categories.reseau' }] },
      '/produits': { corps: { elements: [produit(), produit({ id: 'p2', titre: 'Câble', misEnAvant: false })] } },
    });
    const { default: Accueil } = await import('../app/page');
    const html = renderToStaticMarkup(await Accueil());
    expect(html).toContain('href="/recherche?categorie=reseau"');
    expect(html).toContain('Routeur Wi-Fi 6');
    expect(html).not.toContain('Câble'); // non mis en avant
    expect(html).toContain('45 000 FCFA');
    expect(html).toContain('Prix indicatif, confirmé par devis');
  });

  it('recherche : un lien 1688 propose la commande directe sans interroger le catalogue', async () => {
    api({ '/categories': { corps: [] } });
    const { default: Recherche } = await import('../app/recherche/page');
    const html = renderToStaticMarkup(
      await Recherche({ searchParams: Promise.resolve({ q: 'https://detail.1688.com/offer/1.html' }) }),
    );
    expect(html).toContain('Lien 1688 reconnu.');
    expect(html).toContain('commande directe');
  });

  it('recherche : résultats filtrés, ou message si l’API est indisponible', async () => {
    api({
      '/categories': { corps: [] },
      '/produits?q=routeur&categorie=reseau': { corps: { elements: [produit()] } },
    });
    const { default: Recherche } = await import('../app/recherche/page');
    const html = renderToStaticMarkup(
      await Recherche({ searchParams: Promise.resolve({ q: 'routeur', categorie: 'reseau' }) }),
    );
    expect(html).toContain('1 produit(s)');
    api({ '/categories': { statut: 500, corps: {} }, '/produits': { statut: 500, corps: {} } });
    const panne = renderToStaticMarkup(await Recherche({ searchParams: Promise.resolve({}) }));
    expect(panne).toContain('momentanément indisponible');
  });

  it('fiche : prix indicatif et mention, origine, délai, fournisseur validé, cœur pour se connecter', async () => {
    api({ '/produits/p1': { corps: produit() } });
    const { default: Fiche } = await import('../app/produits/[id]/page');
    const html = renderToStaticMarkup(await Fiche({ params: Promise.resolve({ id: 'p1' }) }));
    expect(html).toContain('Prix indicatif, confirmé par devis');
    expect(html).toContain('Chine');
    expect(html).toContain('12 jours environ');
    expect(html).toContain('Shenzhen Net Co');
    expect(html).toContain('Ajouter aux favoris');
    expect(html).toContain('name="retour" value="/produits/p1"');
  });

  it('fiche : sans prix, « Prix sur devis », délai renvoyé au devis, pas de mention de prix', async () => {
    api({ '/produits/p1': { corps: produit({ prixIndicatif: null, delaiEstimeJours: null }) } });
    const { default: Fiche } = await import('../app/produits/[id]/page');
    const html = renderToStaticMarkup(await Fiche({ params: Promise.resolve({ id: 'p1' }) }));
    expect(html).toContain('Prix sur devis');
    expect(html).toContain('Communiqué dans le devis');
    expect(html).not.toContain('Prix indicatif, confirmé par devis');
  });
});
