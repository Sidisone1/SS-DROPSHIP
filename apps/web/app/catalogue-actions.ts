'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { appelerApi } from '../lib/api';
import { cheminSur, texte } from '../lib/formulaire';
import { lireJetons } from '../lib/session';

/**
 * Cœur des favoris (US-CAT-04) : ajoute ou retire selon l'état affiché. Sans session → connexion, puis retour au produit.
 * Les favoris sont stockés côté API, donc partagés entre le site et l'application.
 */
export async function basculerFavori(f: FormData): Promise<void> {
  const id = texte(f, 'produitId');
  const retour = cheminSur(texte(f, 'retour'), '/favoris');
  const { acces, rafraichissement } = await lireJetons();
  if (!acces) {
    redirect(
      rafraichissement
        ? `/session/rafraichir?suite=${encodeURIComponent(retour)}`
        : `/connexion?suite=${encodeURIComponent(retour)}`,
    );
  }
  const retirer = texte(f, 'action') === 'retirer';
  const r = await appelerApi(`/moi/favoris/${encodeURIComponent(id)}`, {
    methode: retirer ? 'DELETE' : 'PUT',
    jeton: acces,
  });
  if (r.statut === 401) redirect(`/session/rafraichir?suite=${encodeURIComponent(retour)}`);
  revalidatePath('/favoris');
  revalidatePath(`/produits/${id}`);
  redirect(retour);
}
