// Lectures serveur du catalogue public. En cas d'échec de l'API : null (la page affiche « indisponible »), jamais de faux produits.
import { appelerApi } from './api';
import type { CategoriePublique, ProduitPublic } from './catalogue';

export async function lireCategories(): Promise<CategoriePublique[] | null> {
  const r = await appelerApi<CategoriePublique[]>('/categories');
  return r.ok ? r.donnees : null;
}

export async function rechercherProduits(parametres: URLSearchParams): Promise<ProduitPublic[] | null> {
  const r = await appelerApi<{ elements: ProduitPublic[] }>(`/produits${parametres.size ? `?${parametres}` : ''}`);
  return r.ok ? r.donnees.elements : null;
}

/** 404 → « introuvable » (produit masqué ou inexistant) ; autre échec → null. */
export async function lireProduit(id: string): Promise<ProduitPublic | 'introuvable' | null> {
  const r = await appelerApi<ProduitPublic>(`/produits/${encodeURIComponent(id)}`);
  if (r.statut === 404) return 'introuvable';
  return r.ok ? r.donnees : null;
}

/** Favoris du client connecté ; 401 → 'session' pour déclencher le rafraîchissement de session. */
export async function lireFavoris(jeton: string): Promise<ProduitPublic[] | 'session' | null> {
  const r = await appelerApi<ProduitPublic[]>('/moi/favoris', { jeton });
  if (r.statut === 401) return 'session';
  return r.ok ? r.donnees : null;
}

interface FournisseurPublic {
  id: string;
  nom: string;
  paysOrigine: string;
  categories: string[];
  delaiMoyenJours: number | null;
}

export async function lireFournisseurs(filtres = new URLSearchParams()): Promise<FournisseurPublic[] | null> {
  const r = await appelerApi<FournisseurPublic[]>(`/fournisseurs${filtres.size ? `?${filtres}` : ''}`);
  return r.ok ? r.donnees : null;
}
