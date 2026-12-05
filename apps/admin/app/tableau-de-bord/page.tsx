import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Console, Glyphe } from '../../composants/Console';
import { appelerApi } from '../../lib/api';
import { peutAnalyser } from '../../lib/parcours';
import { jetonAcces } from '../../lib/session';
import { MODULES } from '../modules';
import { CommandesDropshipping, Finance, Utilisateurs } from './sections';

/** Tableau de bord (US-ADM-01), réservé au personnel connecté avec double authentification. Aucun chiffre inventé. */
export default async function TableauDeBord({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const jeton = await jetonAcces();
  if (!jeton) redirect('/');
  const moi = await appelerApi<{ nom: string; roles: string[]; adminPrincipal: boolean; code?: string }>('/moi', {
    jeton,
  });
  if (moi.statut === 403 && moi.donnees.code === 'mfa_a_configurer') redirect('/mfa');
  if (!moi.ok || !Array.isArray(moi.donnees.roles) || !moi.donnees.roles.some((r) => r !== 'client')) redirect('/');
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
    <Console
      profil={moi.donnees}
      section="accueil"
      analyse={peutAnalyser(roles)}
      transport={transport}
      finance={finance}
      commandes={dropshipping}
      principal={principal}
    >
      <div className="console-intro">
        <div>
          <p className="console-sur-titre">Pilotage des opérations</p>
          <h1>Tableau de bord</h1>
          <p>Retrouvez les files et les actions autorisées pour votre rôle.</p>
        </div>
        <span className="console-badge">Espace interne</span>
      </div>
      <div className="console-raccourcis">
        {transport && (
          <Link href="/tableau-de-bord/fret">
            <Glyphe nom="fret" />
            <span>
              <strong>Demandes de fret</strong>
              <small>Ouvrir la file logistique</small>
            </span>
          </Link>
        )}
        {dropshipping && (
          <a href="#dropshipping">
            <Glyphe nom="commande" />
            <span>
              <strong>Commandes pour des clients</strong>
              <small>Voir les demandes des acheteurs</small>
            </span>
          </a>
        )}
        {peutAnalyser(roles) && (
          <Link href="/tableau-de-bord/analyse">
            <Glyphe nom="graphe" />
            <span>
              <strong>Analyse des parcours</strong>
              <small>Conversions, activité et blocages</small>
            </span>
          </Link>
        )}
      </div>
      {finance && <Finance jeton={jeton} page={numero} />}
      {dropshipping && <CommandesDropshipping jeton={jeton} />}
      {principal && <Utilisateurs jeton={jeton} recherche={typeof q === 'string' ? q.slice(0, 254) : ''} />}
      <h2 className="console-module-titre">Modules à venir</h2>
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
    </Console>
  );
}
