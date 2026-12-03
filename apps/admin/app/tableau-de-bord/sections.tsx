import { DEVISES, type Devise, ROLES_DELEGUES } from '@ss-dropship/types';
import Link from 'next/link';
import { Formulaire } from '../../composants/Formulaire';
import { appelerApi } from '../../lib/api';
import { attribuerRoles } from '../actions';

export async function Utilisateurs({ jeton, recherche }: { jeton: string; recherche: string }) {
  const r = await appelerApi<
    {
      id: string;
      nom: string;
      email: string | null;
      telephone: string | null;
      roles: string[];
      adminPrincipal: boolean;
    }[]
  >(`/admin/utilisateurs?q=${encodeURIComponent(recherche)}`, { jeton });
  return (
    <section id="utilisateurs" className="carte">
      <h2>Attribution des rôles</h2>
      <form action="/tableau-de-bord#utilisateurs">
        <label>
          Nom, e-mail ou téléphone <input name="q" defaultValue={recherche} />
        </label>{' '}
        <button className="bouton" type="submit">
          Rechercher
        </button>
      </form>
      {!r.ok ? (
        <p role="alert">Impossible de charger les utilisateurs.</p>
      ) : r.donnees.length === 0 ? (
        <p>Aucun utilisateur trouvé.</p>
      ) : (
        r.donnees.map((u) => (
          <details key={u.id}>
            <summary>
              {u.nom} · {u.email ?? u.telephone} ·{' '}
              {u.adminPrincipal
                ? 'Administrateur principal'
                : u.roles
                    .map((role) => ROLES_DELEGUES[role as keyof typeof ROLES_DELEGUES] ?? 'Administrateur')
                    .join(', ')}
            </summary>
            {!u.adminPrincipal && (
              <Formulaire
                key={u.roles.join(',')}
                action={attribuerRoles.bind(null, u.id)}
                bouton="Enregistrer les rôles"
              >
                <fieldset>
                  <legend>Accès de {u.nom}</legend>
                  {Object.entries(ROLES_DELEGUES).map(([role, libelle]) => (
                    <div key={role}>
                      <label className="choix-role">
                        <input name="roles" type="checkbox" value={role} defaultChecked={u.roles.includes(role)} />{' '}
                        {libelle}
                      </label>
                    </div>
                  ))}
                </fieldset>
              </Formulaire>
            )}
          </details>
        ))
      )}
    </section>
  );
}

const TYPES_MOUVEMENTS: Record<string, string> = {
  recharge: 'Dépôt',
  retrait: 'Retrait',
  paiement_commande: 'Paiement de commande',
  paiement_fret: 'Paiement du fret',
  frais_stockage: 'Frais de stockage',
  livraison_locale: 'Livraison locale',
  remboursement: 'Remboursement',
  recompense_parrainage: 'Récompense de parrainage',
  correction: 'Correction',
};

function afficherMontant(valeur: string, devise: string) {
  const montant = BigInt(valeur);
  const decimales = DEVISES[devise as Devise]?.decimales ?? 0;
  const facteur = 10n ** BigInt(decimales);
  const absolu = montant < 0n ? -montant : montant;
  const entier = (absolu / facteur).toLocaleString('fr-FR');
  const fraction = decimales ? `,${(absolu % facteur).toString().padStart(decimales, '0')}` : '';
  return `${montant < 0n ? '−' : '+'}${entier}${fraction} ${devise === 'XOF' ? 'FCFA' : devise}`;
}

export async function Finance({ jeton, page }: { jeton: string; page: number }) {
  const r = await appelerApi<{
    mouvements: {
      id: string;
      montant: string;
      devise: string;
      creeLe: string;
      transaction: { id: string; type: string };
    }[];
    pageSuivante: boolean;
  }>(`/admin/finance?page=${page}`, { jeton });
  return (
    <section className="carte" id="wallet">
      <h2>Wallet et paiements</h2>
      <p>Dépôts, retraits et autres mouvements inscrits au registre.</p>
      {!r.ok ? (
        <p role="alert">Impossible de charger les mouvements.</p>
      ) : r.donnees.mouvements.length === 0 ? (
        <p>Aucun mouvement enregistré sur cette page.</p>
      ) : (
        <ul>
          {r.donnees.mouvements.map((m) => (
            <li key={m.id}>
              {new Date(m.creeLe).toLocaleString('fr-FR', { timeZone: 'UTC' })} UTC ·{' '}
              {TYPES_MOUVEMENTS[m.transaction.type] ?? m.transaction.type} ·{' '}
              <strong>{afficherMontant(m.montant, m.devise)}</strong>
              <br />
              <small>Référence {m.transaction.id}</small>
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="Pages des mouvements">
        {page > 1 && <Link href={`?page=${page - 1}#wallet`}>Page précédente</Link>}{' '}
        {r.ok && r.donnees.pageSuivante && <Link href={`?page=${page + 1}#wallet`}>Page suivante</Link>}
      </nav>
    </section>
  );
}

export async function CommandesDropshipping({ jeton }: { jeton: string }) {
  const r = await appelerApi<
    {
      reference: string;
      etat: string;
      demande: { description: string; liens: string[]; quantite: number; variante: string | null };
      destinataire: { nom: string; telephone: string; adresse: string };
    }[]
  >('/admin/commandes-dropshipping', { jeton });
  return (
    <section className="carte" id="dropshipping">
      <h2>Commandes pour des clients</h2>
      {!r.ok ? (
        <p role="alert">Impossible de charger les commandes.</p>
      ) : r.donnees.length === 0 ? (
        <p>Aucune commande pour un client.</p>
      ) : (
        r.donnees.map((c) => (
          <details key={c.reference}>
            <summary>
              {c.reference} · {c.demande.description} ·{' '}
              {c.etat === 'devis_demande' ? 'Devis en attente' : c.etat.replaceAll('_', ' ')}
            </summary>
            <p>
              <a href={c.demande.liens[0]} target="_blank" rel="noreferrer">
                Ouvrir le produit
              </a>{' '}
              · Quantité {c.demande.quantite}
              {c.demande.variante && ` · Variante ${c.demande.variante}`}
            </p>
            <p>
              {c.destinataire.nom} · {c.destinataire.telephone}
              <br />
              {c.destinataire.adresse}
            </p>
          </details>
        ))
      )}
    </section>
  );
}
