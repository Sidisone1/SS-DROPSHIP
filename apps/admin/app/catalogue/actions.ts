'use server';

import { traduire } from '@ss-dropship/i18n';
import { ETATS_VALIDATION } from '@ss-dropship/types';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { appelerApi, type ErreurApi } from '../../lib/api';
import {
  corpsCategorie,
  corpsFournisseur,
  corpsProduit,
  TYPES_CATALOGUE,
  type TypeCatalogue,
} from '../../lib/catalogue';
import { type EtatFormulaire, etatDepuisErreur, texte } from '../../lib/formulaire';
import { jetonAcces } from '../../lib/session';

const SUCCES_CREATION = traduire('admin.catalogue.cree');
const SUCCES_MODIFICATION = traduire('admin.catalogue.enregistre');
const SUCCES_CATEGORIE = traduire('admin.catalogue.categorieCreee');

async function jeton(): Promise<string> {
  const j = await jetonAcces();
  if (!j) redirect('/');
  return j;
}

/** Envoie la requête ; session expirée → reconnexion ; erreur métier → message affiché dans le formulaire. */
async function envoyer(
  type: TypeCatalogue,
  chemin: string,
  methode: 'POST' | 'PATCH',
  corps: unknown,
  succes: string,
): Promise<EtatFormulaire> {
  const r = await appelerApi<ErreurApi>(`/admin/catalogue/${chemin}`, { methode, corps, jeton: await jeton() });
  if (r.statut === 401) redirect('/');
  if (!r.ok) return etatDepuisErreur(r.donnees);
  // « layout » : rafraîchit la liste et les pages de détail sous ce chemin.
  revalidatePath(`/catalogue/${type}`, 'layout');
  return { succes };
}

const identifiant = (f: FormData) => encodeURIComponent(texte(f, 'id'));

export async function creerCategorie(_: EtatFormulaire, f: FormData) {
  return envoyer('categories', 'categories', 'POST', corpsCategorie(f), SUCCES_CATEGORIE);
}
export async function modifierCategorie(_: EtatFormulaire, f: FormData) {
  return envoyer('categories', `categories/${identifiant(f)}`, 'PATCH', corpsCategorie(f), SUCCES_MODIFICATION);
}
export async function creerFournisseur(_: EtatFormulaire, f: FormData) {
  return envoyer('fournisseurs', 'fournisseurs', 'POST', corpsFournisseur(f), SUCCES_CREATION);
}
export async function modifierFournisseur(_: EtatFormulaire, f: FormData) {
  return envoyer('fournisseurs', `fournisseurs/${identifiant(f)}`, 'PATCH', corpsFournisseur(f), SUCCES_MODIFICATION);
}
export async function creerProduit(_: EtatFormulaire, f: FormData) {
  return envoyer('produits', 'produits', 'POST', corpsProduit(f), SUCCES_CREATION);
}
export async function modifierProduit(_: EtatFormulaire, f: FormData) {
  return envoyer('produits', `produits/${identifiant(f)}`, 'PATCH', corpsProduit(f), SUCCES_MODIFICATION);
}

/** Valider, masquer ou renvoyer en validation. L'erreur éventuelle (ex. fournisseur non validé) revient dans l'URL. */
export async function changerEtat(f: FormData): Promise<void> {
  const type = texte(f, 'type') as TypeCatalogue;
  const etat = texte(f, 'etat');
  if (!TYPES_CATALOGUE.includes(type) || type === 'categories') redirect('/catalogue');
  if (!(ETATS_VALIDATION as readonly string[]).includes(etat)) redirect(`/catalogue/${type}`);
  const r = await appelerApi<ErreurApi>(`/admin/catalogue/${type}/${identifiant(f)}/etat`, {
    corps: { etat },
    jeton: await jeton(),
  });
  if (r.statut === 401) redirect('/');
  revalidatePath(`/catalogue/${type}`, 'layout');
  redirect(`/catalogue/${type}${r.ok ? '' : `?erreur=${encodeURIComponent(r.donnees.code ?? 'erreur')}`}`);
}
