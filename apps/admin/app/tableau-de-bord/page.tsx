import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { appelerApi } from '../../lib/api';
import { jetonAcces } from '../../lib/session';
import { deconnecter } from '../actions';
import { MODULES } from '../modules';
import { CommandesDropshipping, Finance, Utilisateurs } from './sections';

/** Tableau de bord (US-ADM-01), réservé au personnel connecté avec double authentification. Aucun chiffre inventé. */
export default async function TableauDeBord({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const t = traducteur('fr');
  const jeton = await jetonAcces();
  if (!jeton) redirect('/');
  const moi = await appelerApi<{ nom: string; roles: string[]; adminPrincipal: boolean; code?: string }>('/moi', {
    jeton,
  });
  if (moi.statut === 403 && moi.donnees.code === 'mfa_a_configurer') redirect('/mfa');
  if (!moi.ok || !moi.donnees.roles.some((r) => r !== 'client')) redirect('/');
  const roles = moi.donnees.roles;
  const visibles = MODULES.filter((m) => m.roles.some((r) => roles.includes(r)));
  const { q, page } = await searchParams;
  const numero = typeof page === 'string' && /^\d{1,5}$/.test(page) ? Math.max(1, Number(page)) : 1;
  const finance = visibles.some((m) => m.cle === 'wallet');
  const dropshipping = roles.some((role) => ['admin', 'agent_achat', 'logistique'].includes(role));
  const principal = moi.donnees.adminPrincipal && roles.includes('admin');
  const transport = visibles.some((m) => m.cle === 'transport');
  const apercus = visibles.filter((m) => !['wallet', 'transport'].includes(m.cle));
  return (
    <div className="admin">
      <aside className="menu">
        <strong>SS DROPSHIP</strong>
        <nav>
          {transport && <Link href="/tableau-de-bord/fret">Demandes de fret</Link>}
          {finance && <a href="#wallet">Wallet et paiements</a>}
          {dropshipping && <a href="#dropshipping">Commandes pour des clients</a>}
          {principal && <a href="#utilisateurs">Attribution des rôles</a>}
          {apercus.map((m) => (
            <span key={m.cle}>{m.titre}</span>
          ))}
        </nav>
        <p className="note-menu">
          {moi.donnees.nom} · {roles.join(', ')}
        </p>
        <form action={deconnecter}>
          <button type="submit" className="bouton">
            {t('auth.deconnexion')}
          </button>
        </form>
      </aside>
      <main className="contenu">
        <h1>Tableau de bord</h1>
        {finance && <Finance jeton={jeton} page={numero} />}
        {dropshipping && <CommandesDropshipping jeton={jeton} />}
        {principal && <Utilisateurs jeton={jeton} recherche={typeof q === 'string' ? q.slice(0, 254) : ''} />}
        <div className="grille">
          {apercus.map((m) => (
            <article key={m.cle} className="carte">
              <h2>{m.titre}</h2>
              <p>{m.description}</p>
              <p className="valeur">
                <span aria-hidden="true">—</span>
                <span className="visuellement-cache">Aucune donnée</span>
              </p>
              <p className="note">
                Rôles : {m.roles.join(', ')} · Sprint {m.sprint}
              </p>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
