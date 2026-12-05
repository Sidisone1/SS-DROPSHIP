'use server';

import { revalidatePath } from 'next/cache';
import { appelerApi, type ErreurApi } from '../../../lib/api';
import { type EtatFormulaire, etatDepuisErreur, texte } from '../../../lib/formulaire';
import { jetonAcces } from '../../../lib/session';

export async function prendreEnCharge(_: EtatFormulaire, f: FormData): Promise<EtatFormulaire> {
  const jeton = await jetonAcces();
  if (!jeton) return { message: 'Reconnectez-vous au back-office.' };
  const ref = texte(f, 'reference');
  if (!/^FRET-[\dA-F]{20}$/.test(ref)) return { message: 'Référence invalide.' };
  const r = await appelerApi<ErreurApi>(`/admin/demandes-fret/${ref}/prise-en-charge`, { jeton, methode: 'POST' });
  if (!r.ok) return etatDepuisErreur(r.donnees);
  revalidatePath('/tableau-de-bord/fret');
  return { succes: 'Demande prise en charge.' };
}
