// Lectures serveur du catalogue admin. Aucune donnée de démonstration : uniquement ce que renvoie l'API.
import type { EtatValidation } from '@ss-dropship/types';
import { redirect } from 'next/navigation';
import { appelerApi } from './api';

export interface CategorieAdmin {
  id: string;
  slug: string;
  cleLibelle: string;
  ordre: number;
  parentId: string | null;
  nombreProduits: number;
}
export interface FournisseurAdmin {
  id: string;
  nom: string;
  paysOrigine: string;
  ville: string | null;
  categories: string[];
  delaiMoyenJours: number | null;
  contactInterne: Record<string, string> | null;
  etat: EtatValidation;
}
export interface ProduitAdmin {
  id: string;
  titre: string;
  description: string | null;
  categorieId: string;
  fournisseurId: string | null;
  prixIndicatif: number | null;
  devise: string | null;
  variantes: unknown;
  medias: string[];
  misEnAvant: boolean;
  etat: EtatValidation;
  majLe: string;
}

/** GET admin ; 401 → reconnexion ; 404 → null ; autre échec → exception (page d'erreur Next). */
export async function lireAdmin<T>(chemin: string, jeton: string): Promise<T | null> {
  const r = await appelerApi<T>(`/admin/catalogue/${chemin}`, { jeton });
  if (r.statut === 401) redirect('/');
  if (r.statut === 404) return null;
  if (!r.ok) throw new Error(`API catalogue indisponible (${r.statut}).`);
  return r.donnees;
}

export function etatDepuisRecherche(valeur: string | undefined): EtatValidation | undefined {
  return valeur === 'a_valider' || valeur === 'valide' || valeur === 'masque' ? valeur : undefined;
}
