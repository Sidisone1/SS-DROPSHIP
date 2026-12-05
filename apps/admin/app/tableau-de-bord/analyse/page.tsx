import { redirect } from 'next/navigation';
import { AnalyseParcours } from '../../../composants/AnalyseParcours';
import { Console } from '../../../composants/Console';
import { appelerApi } from '../../../lib/api';
import { filtres, peutAnalyser } from '../../../lib/parcours';
import { jetonAcces } from '../../../lib/session';

export default async function Analyse({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const jeton = await jetonAcces();
  if (!jeton) redirect('/');
  const moi = await appelerApi<{ nom: string; roles: string[]; adminPrincipal: boolean; code?: string }>('/moi', {
    jeton,
  });
  if (moi.statut === 403 && moi.donnees.code === 'mfa_a_configurer') redirect('/mfa');
  if (!moi.ok || !Array.isArray(moi.donnees.roles)) redirect('/');
  if (!peutAnalyser(moi.donnees.roles)) redirect('/tableau-de-bord');
  // Données fictives uniquement : opt-in local ou Vercel Preview, jamais sur une cible de production.
  const simulation =
    process.env.SS_ANALYSE_DEMO === '1' &&
    (process.env.NODE_ENV === 'development' || process.env.VERCEL_ENV === 'preview');
  return (
    <Console
      profil={moi.donnees}
      section="analyse"
      analyse
      transport
      finance
      commandes
      principal={moi.donnees.adminPrincipal}
    >
      <AnalyseParcours choix={filtres(await searchParams)} simulation={simulation} />
    </Console>
  );
}
