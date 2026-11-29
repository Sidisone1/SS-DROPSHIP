// Outils purs (testés) : transforment les formulaires du catalogue en corps de requête pour l'API admin (US-CAT-06).
// Les contrôles définitifs restent faits par l'API ; ici on ne fait que convertir les saisies.
import { type EtatValidation, TRANSITIONS_VALIDATION } from '@ss-dropship/types';
import { texte } from './formulaire';

export type TypeCatalogue = 'categories' | 'fournisseurs' | 'produits';
export const TYPES_CATALOGUE: readonly TypeCatalogue[] = ['produits', 'fournisseurs', 'categories'];

/** Champ vide → null (effacement), sinon le texte saisi. */
const ouNull = (f: FormData, nom: string): string | null => texte(f, nom) || null;

/** « 45 000 » ou « 45000 » → 45000 ; vide → null ; autre saisie → NaN (refusée par l'API avec un message). */
export function montantEntier(saisie: string): number | null {
  const nettoye = saisie.replace(/[\s  ]/g, '');
  if (!nettoye) return null;
  return /^\d+$/.test(nettoye) ? Number(nettoye) : Number.NaN;
}

/** Liste séparée par des virgules ou des retours à la ligne, sans doublon ni élément vide. */
export function liste(saisie: string): string[] {
  return [
    ...new Set(
      saisie
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
}

/** Lignes « clé : valeur » → objet ; vide → null. Sert aux coordonnées internes des fournisseurs. */
export function cleValeur(saisie: string): Record<string, string> | null {
  const paires = saisie
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf(':');
      return i > 0 ? ([l.slice(0, i).trim(), l.slice(i + 1).trim()] as const) : (['note', l] as const);
    });
  return paires.length ? Object.fromEntries(paires) : null;
}

export function corpsCategorie(f: FormData) {
  const ordre = montantEntier(texte(f, 'ordre'));
  return {
    slug: texte(f, 'slug').toLowerCase(),
    cleLibelle: texte(f, 'cleLibelle'),
    ordre: ordre ?? 0,
    parentId: ouNull(f, 'parentId'),
  };
}

export function corpsFournisseur(f: FormData) {
  return {
    nom: texte(f, 'nom'),
    paysOrigine: texte(f, 'paysOrigine').toUpperCase(),
    ville: ouNull(f, 'ville'),
    categories: liste(texte(f, 'categories').toLowerCase()),
    delaiMoyenJours: montantEntier(texte(f, 'delaiMoyenJours')),
    contactInterne: cleValeur(String(f.get('contactInterne') ?? '')),
  };
}

/** Le prix indicatif part avec sa devise (XOF par défaut) ; sans prix, la devise est effacée aussi. */
export function corpsProduit(f: FormData) {
  const prixIndicatif = montantEntier(texte(f, 'prixIndicatif'));
  return {
    titre: texte(f, 'titre'),
    description: ouNull(f, 'description'),
    categorieId: texte(f, 'categorieId'),
    fournisseurId: texte(f, 'fournisseurId'),
    prixIndicatif,
    devise: prixIndicatif === null ? null : (texte(f, 'devise') || 'XOF').toUpperCase(),
    variantes: liste(texte(f, 'variantes')),
    medias: liste(String(f.get('medias') ?? '')),
    misEnAvant: f.get('misEnAvant') === 'on',
  };
}

/** Boutons d'état proposés pour un élément : uniquement les transitions permises par la règle partagée. */
export function actionsEtat(etat: EtatValidation): readonly EtatValidation[] {
  return TRANSITIONS_VALIDATION[etat];
}

/** Affichage d'un montant indicatif : « 45 000 XOF » ; jamais de valeur inventée quand il n'y en a pas. */
export function afficherMontant(valeur: number | null, devise: string | null): string {
  if (valeur === null || !devise) return '—';
  return `${new Intl.NumberFormat('fr-FR').format(valeur).replace(/ /g, ' ')} ${devise}`;
}

/** Message lisible pour un refus de changement d'état renvoyé dans l'URL après redirection. */
export function messageErreurEtat(code: string | undefined): string | null {
  if (!code) return null;
  const messages: Record<string, string> = {
    fournisseur_non_valide: 'Validez d’abord le fournisseur de ce produit.',
    transition_interdite: 'Ce changement d’état n’est pas autorisé.',
    introuvable: 'Élément introuvable : il a peut-être été modifié entre-temps.',
  };
  return messages[code] ?? 'Le changement d’état a échoué. Réessayez.';
}
