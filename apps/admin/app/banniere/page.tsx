import { type BanniereAccueil, DESTINATIONS_BANNIERE, VISUELS_BANNIERE } from '@ss-dropship/types';
import { redirect } from 'next/navigation';
import { appelerApi } from '../../lib/api';
import { jetonAcces } from '../../lib/session';
import { enregistrerBanniere } from './actions';

export default async function PageBanniere({
  searchParams,
}: {
  searchParams: Promise<{ enregistre?: string; erreur?: string }>;
}) {
  const jeton = await jetonAcces();
  if (!jeton) redirect('/');
  const resultat = await appelerApi<{ banniere: BanniereAccueil | null }>('/admin/contenu/banniere', { jeton });
  if (resultat.statut === 401 || resultat.statut === 403) redirect('/tableau-de-bord');
  const { enregistre, erreur } = await searchParams;
  const b = resultat.donnees.banniere;
  return (
    <main className="contenu">
      <a href="/tableau-de-bord">Retour au tableau de bord</a>
      <h1>Bannière d’accueil</h1>
      {enregistre && <p role="status">Bannière enregistrée.</p>}
      {erreur && <p role="alert">Enregistrement impossible. Vérifiez les champs et réessayez.</p>}
      {!resultat.ok ? (
        <p role="alert">Impossible de charger la bannière.</p>
      ) : (
        <form action={enregistrerBanniere} className="carte">
          <p>
            <label>
              Titre <input name="titre" maxLength={64} required defaultValue={b?.titre} />
            </label>
          </p>
          <p>
            <label>
              Texte <textarea name="texte" maxLength={130} defaultValue={b?.texte} />
            </label>
          </p>
          <p>
            <label>
              Libellé du lien <input name="bouton" maxLength={36} required defaultValue={b?.bouton} />
            </label>
          </p>
          <p>
            <label>
              Destination{' '}
              <select name="destination" defaultValue={b?.destination ?? 'services'}>
                {Object.entries(DESTINATIONS_BANNIERE).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
          </p>
          <p>
            <label>
              Visuel{' '}
              <select name="visuel" defaultValue={b?.visuel ?? 'box'}>
                {Object.entries(VISUELS_BANNIERE).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </p>
          <p>
            <label>
              <input name="active" type="checkbox" defaultChecked={b?.active ?? false} /> Afficher à l’accueil
            </label>
          </p>
          <button className="bouton" type="submit">
            Enregistrer la bannière
          </button>
        </form>
      )}
    </main>
  );
}
