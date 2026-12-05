'use server';

import type { ResumeDemandeFret } from '@ss-dropship/types';
import { revalidatePath } from 'next/cache';
import { appelerApi, type ErreurApi } from '../../lib/api';
import { type EtatFormulaire, etatDepuisErreur, texte } from '../../lib/formulaire';
import { lireJetons } from '../../lib/session';

export async function soumettreFret(_: EtatFormulaire, f: FormData): Promise<EtatFormulaire> {
  const { acces } = await lireJetons();
  if (!acces) return { message: 'Connectez-vous pour envoyer votre demande à SS DROPSHIP.' };
  const champs = ['cle', 'origine', 'destination', 'mode', 'transporteur', 'emballage'] as const;
  const mesures = ['quantite', 'kg', 'longueurCm', 'largeurCm', 'hauteurCm'] as const;
  const corps = {
    ...Object.fromEntries(champs.map((nom) => [nom, texte(f, nom)])),
    ...Object.fromEntries(mesures.map((nom) => [nom, Number(texte(f, nom))])),
  };
  const r = await appelerApi<ResumeDemandeFret & ErreurApi>('/moi/demandes-fret', { jeton: acces, corps });
  if (!r.ok) return etatDepuisErreur(r.donnees);
  revalidatePath('/fret');
  return { succes: `Demande ${r.donnees.reference} enregistrée chez SS DROPSHIP. Aucun envoi au transporteur.` };
}
