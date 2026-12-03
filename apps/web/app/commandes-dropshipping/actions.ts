'use server';

import { redirect } from 'next/navigation';
import { appelerApi, type ErreurApi } from '../../lib/api';
import { type EtatFormulaire, etatDepuisErreur, texte } from '../../lib/formulaire';
import { lireJetons } from '../../lib/session';

export async function commander(_: EtatFormulaire, f: FormData): Promise<EtatFormulaire> {
  const { acces } = await lireJetons();
  if (!acces) return { message: 'Votre session a expiré. Reconnectez-vous pour commander.' };
  const r = await appelerApi<{ reference: string } & ErreurApi>('/moi/commandes-dropshipping', {
    jeton: acces,
    corps: {
      cle: texte(f, 'cle'),
      lien: texte(f, 'lien'),
      produit: texte(f, 'produit'),
      quantite: Number(texte(f, 'quantite')),
      variante: texte(f, 'variante'),
      destinataire: { nom: texte(f, 'nom'), telephone: texte(f, 'telephone'), adresse: texte(f, 'adresse') },
    },
  });
  if (!r.ok) return etatDepuisErreur(r.donnees);
  redirect(`/commandes-dropshipping?confirmation=${encodeURIComponent(r.donnees.reference)}`);
}
