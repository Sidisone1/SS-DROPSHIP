// Outils purs (testés) du catalogue côté site : libellés, icônes, analyse de la recherche, filtres et prix.
// Aucune donnée de démonstration : les produits viennent uniquement de l'API.
import { CLES, type CleTraduction, traduire } from '@ss-dropship/i18n';
import { validerLienProduit } from '@ss-dropship/types';

export interface CategoriePublique {
  id: string;
  slug: string;
  /** Clé de traduction saisie au back-office. */
  libelle: string;
}

export interface ProduitPublic {
  id: string;
  titre: string;
  description: string;
  categorie: CategoriePublique;
  medias: string[];
  variantes: unknown;
  prixIndicatif: { valeur: number; devise: string } | null;
  mentionPrix: string;
  origine: string;
  delaiEstimeJours: number | null;
  fournisseur: { id: string; nom: string; paysOrigine: string } | null;
  misEnAvant: boolean;
}

const ICONES_CATEGORIES: Record<string, string> = {
  telephones: 'mobile',
  informatique: 'laptop',
  'jeux-video': 'game',
  reseau: 'wifi',
  electronique: 'cpu',
};

/** Icône Bogolan de la catégorie ; une catégorie nouvelle prend l'icône générique. */
export const iconeCategorie = (slug: string): string => ICONES_CATEGORIES[slug] ?? 'grid';

/** Libellé traduit si la clé existe, sinon le slug lisible (« objets-maison » → « Objets maison »). */
export function libelleCategorie(c: Pick<CategoriePublique, 'slug' | 'libelle'>): string {
  if ((CLES as readonly string[]).includes(c.libelle)) return traduire(c.libelle as CleTraduction);
  const texte = c.slug.replace(/-/g, ' ');
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

export type AnalyseRecherche =
  | { type: 'vide' }
  | { type: 'texte'; terme: string }
  | { type: 'lien'; url: string; site: string }
  | { type: 'lienRefuse'; message: string };

/** Un lien collé (US-CAT-02) est reconnu via la règle partagée ; un texte est cherché dans le catalogue. */
export function analyserRecherche(saisie: string | undefined): AnalyseRecherche {
  const terme = (saisie ?? '').trim();
  if (!terme) return { type: 'vide' };
  if (!/^https?:\/\//i.test(terme) && !/^www\./i.test(terme)) return { type: 'texte', terme };
  try {
    const url = validerLienProduit(/^www\./i.test(terme) ? `https://${terme}` : terme);
    const hote = url.hostname.toLowerCase().replace(/^www\./, '');
    const site = hote.endsWith('1688.com') ? '1688' : hote.endsWith('alibaba.com') ? 'Alibaba' : 'Trendyol';
    return { type: 'lien', url: url.toString(), site };
  } catch (e) {
    return { type: 'lienRefuse', message: (e as Error).message };
  }
}

export interface FiltresSaisis {
  q?: string;
  categorie?: string;
  prixMin?: string;
  prixMax?: string;
}

/** Paramètres envoyés à l'API : on ne garde que les valeurs valides (entiers ≥ 0, min ≤ max). */
export function parametresRecherche(f: FiltresSaisis): URLSearchParams {
  const p = new URLSearchParams();
  const terme = f.q?.trim();
  if (terme) p.set('q', terme);
  if (f.categorie && /^[a-z0-9-]+$/.test(f.categorie)) p.set('categorie', f.categorie);
  const entier = (v?: string) => {
    const n = (v ?? '').replace(/[\s  ]/g, '');
    return /^\d+$/.test(n) && Number.isSafeInteger(Number(n)) ? n : undefined;
  };
  const min = entier(f.prixMin);
  const max = entier(f.prixMax);
  if (min !== undefined && max !== undefined && Number(min) > Number(max)) return p;
  if (min !== undefined) p.set('prixMin', min);
  if (max !== undefined) p.set('prixMax', max);
  return p;
}

/** « 45 000 FCFA » pour le XOF ; sinon montant + code devise. Sans prix : « Prix sur devis ». */
export function afficherPrix(prix: ProduitPublic['prixIndicatif']): string {
  if (!prix) return traduire('catalogue.prix.surDevis');
  const montant = new Intl.NumberFormat('fr-FR').format(prix.valeur).replace(/[  ]/g, ' ');
  return `${montant} ${prix.devise === 'XOF' ? 'FCFA' : prix.devise}`;
}

/** Nom du pays d'origine en français (« CN » → « Chine ») ; code brut si inconnu. */
export function nomPays(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return code || '—';
  try {
    return new Intl.DisplayNames(['fr'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export const variantesListe = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : [];

/** Seules les URL https sont affichées comme images ; les clés de stockage attendent le service de médias. */
export const imageAffichable = (media: string): boolean => /^https:\/\//.test(media);
