import { etatsFret, type ResumeDemandeFret } from '@ss-dropship/types';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Formulaire } from '../../../composants/Formulaire';
import { appelerApi, type ErreurApi } from '../../../lib/api';
import { jetonAcces } from '../../../lib/session';
import { prendreEnCharge } from './actions';

type DemandeAdmin = ResumeDemandeFret & { kg: number; longueurCm: number; largeurCm: number; hauteurCm: number };
const format = new Intl.NumberFormat('fr-FR', { maximumSignificantDigits: 8 });
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Bamako' });

export default async function FretAdmin() {
  const jeton = await jetonAcces();
  if (!jeton) redirect('/');
  const r = await appelerApi<DemandeAdmin[] | ErreurApi>('/admin/demandes-fret', { jeton });
  if (r.statut === 401) redirect('/');
  if (r.statut === 403) redirect('/tableau-de-bord');
  const demandes = r.ok && Array.isArray(r.donnees) ? r.donnees : null;
  return (
    <main className="contenu">
      <Link href="/tableau-de-bord">Retour au tableau de bord</Link>
      <h1>Demandes de fret</h1>
      <p>Prenez en charge une demande client. Aucun devis ni envoi au transporteur n’est déclenché.</p>
      {!demandes ? (
        <p role="alert">Impossible de charger la file de fret.</p>
      ) : demandes.length === 0 ? (
        <p>Aucune demande de fret.</p>
      ) : (
        <div className="grille">
          {demandes.map((d) => (
            <article className="carte" key={d.reference}>
              <h2>
                {d.origine} → {d.destination}
              </h2>
              <p>
                <strong>{d.reference}</strong> · Reçue le {date.format(new Date(d.creeLe))}
              </p>
              <p>
                {d.mode === 'avion' ? 'Avion' : 'Bateau'} · {d.transporteur || 'Sans préférence'} · {d.quantite} ×{' '}
                {d.emballage}
              </p>
              <p>
                {d.longueurCm} × {d.largeurCm} × {d.hauteurCm} cm et {format.format(d.kg)} kg par colis
              </p>
              <p>
                {format.format(d.poidsTotalKg)} kg · {format.format(d.volumeTotalM3)} m³ au total
              </p>
              <p>
                <strong>{etatsFret[d.etat]}</strong>
                {d.priseLe ? ` depuis le ${date.format(new Date(d.priseLe))}` : ''}
              </p>
              {d.etat === 'en_attente' && (
                <Formulaire action={prendreEnCharge} bouton="Prendre en charge">
                  <input type="hidden" name="reference" value={d.reference} />
                </Formulaire>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
