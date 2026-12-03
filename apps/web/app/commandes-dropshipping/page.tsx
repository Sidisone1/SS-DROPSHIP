import { randomUUID } from 'node:crypto';
import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EnTete } from '../../composants/EnTete';
import { Formulaire } from '../../composants/Formulaire';
import { appelerApi } from '../../lib/api';
import { lireJetons } from '../../lib/session';
import { commander } from './actions';

interface Commande {
  reference: string;
  etat: string;
  demande: { description: string; quantite: number };
  destinataire: { nom: string; adresse: string };
}

export default async function CommandesDropshipping({
  searchParams,
}: {
  searchParams: Promise<{ confirmation?: string }>;
}) {
  const { acces, rafraichissement } = await lireJetons();
  const reprise = '/session/rafraichir?suite=/commandes-dropshipping';
  if (!acces) redirect(rafraichissement ? reprise : '/connexion?suite=/commandes-dropshipping');
  const r = await appelerApi<Commande[]>('/moi/commandes-dropshipping', { jeton: acces });
  if (r.statut === 401) redirect(reprise);
  if (r.statut === 403) redirect('/compte');
  const { confirmation } = await searchParams;
  return (
    <>
      <EnTete t={traducteur('fr')} />
      <main className="conteneur etroit">
        <Link href="/compte">Mon compte</Link>
        <h1>Commander pour un client</h1>
        {r.ok && r.donnees.some((c) => c.reference === confirmation) && (
          <p className="info" role="status">
            Commande {confirmation} enregistrée. Votre devis est en attente.
          </p>
        )}
        <section className="carte">
          <p>
            Indiquez le produit à acheter et les coordonnées du client à livrer. La demande de devis sera suivie depuis
            votre compte.
          </p>
          <Formulaire key={confirmation} action={commander} bouton="Demander un devis">
            <input type="hidden" name="cle" value={randomUUID()} />
            <label>
              Lien du produit <input name="lien" type="url" required maxLength={2048} />
            </label>
            <label>
              Produit <input name="produit" required maxLength={500} />
            </label>
            <label>
              Quantité <input name="quantite" type="number" defaultValue={1} min={1} max={1000} required />
            </label>
            <label>
              Variante (facultatif) <input name="variante" maxLength={120} />
            </label>
            <label>
              Nom du destinataire <input name="nom" required maxLength={120} />
            </label>
            <label>
              Téléphone du destinataire au format international{' '}
              <input name="telephone" type="tel" placeholder="+223…" required />
            </label>
            <label>
              Adresse de livraison{' '}
              <input name="adresse" placeholder="Ville, quartier, rue ou repère" required maxLength={400} />
            </label>
          </Formulaire>
        </section>
        <section className="carte">
          <h2>Mes commandes pour des clients</h2>
          {!r.ok ? (
            <p role="alert">Impossible de charger les commandes.</p>
          ) : r.donnees.length === 0 ? (
            <p>Vous n’avez encore aucune commande pour un client.</p>
          ) : (
            <ul>
              {r.donnees.map((c) => (
                <li key={c.reference}>
                  <strong>{c.reference}</strong> · {c.demande.description} × {c.demande.quantite}
                  <br />
                  {c.destinataire.nom} · {c.destinataire.adresse}
                  <br />
                  {c.etat === 'devis_demande' ? 'Devis en attente' : c.etat.replaceAll('_', ' ')}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
