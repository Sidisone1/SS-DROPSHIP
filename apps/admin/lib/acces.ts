// Contrôle d'accès des pages du back-office : session, double authentification et rôle exigé (ADR-004).
import { redirect } from 'next/navigation';
import { appelerApi } from './api';
import { jetonAcces } from './session';

export interface Personnel {
  jeton: string;
  nom: string;
  roles: string[];
}

/** Redirige vers la connexion, l'activation MFA ou le tableau de bord si le rôle manque ; sinon renvoie la session. */
export async function exigerRole(...rolesExiges: string[]): Promise<Personnel> {
  const jeton = await jetonAcces();
  if (!jeton) redirect('/');
  const moi = await appelerApi<{ nom: string; roles: string[]; code?: string }>('/moi', { jeton });
  if (moi.statut === 403 && moi.donnees.code === 'mfa_a_configurer') redirect('/mfa');
  if (!moi.ok || !moi.donnees.roles.some((r) => r !== 'client')) redirect('/');
  if (rolesExiges.length && !rolesExiges.some((r) => moi.donnees.roles.includes(r))) redirect('/tableau-de-bord');
  return { jeton, nom: moi.donnees.nom, roles: moi.donnees.roles };
}
