import { traducteur } from '@ss-dropship/i18n';
import { etatsFret, type ResumeDemandeFret } from '@ss-dropship/types';
import Link from 'next/link';
import { EnTete } from '../../composants/EnTete';
import { Icone } from '../../composants/Icone';
import { appelerApi } from '../../lib/api';
import { lireJetons } from '../../lib/session';
import { CalculateurFret } from './calculateur';

export default async function Fret() {
  const { acces } = await lireJetons();
  const historique = acces ? await appelerApi<ResumeDemandeFret[]>('/moi/demandes-fret', { jeton: acces }) : null;
  return (
    <>
      <EnTete t={traducteur('fr')} />
      <main className="conteneur fret">
        <Link href="/">Retour à l’accueil</Link>
        <h1 className="ligne">
          <Icone nom="ship" libelle="" /> Fret et calcul du transport
        </h1>
        <p>Préparez votre envoi avant de demander un tarif. Ce calcul ne transmet aucune demande.</p>
        <CalculateurFret connecte={Boolean(acces)} />
        {historique && (
          <section className="carte" aria-labelledby="mes-demandes-fret">
            <h2 id="mes-demandes-fret">Mes demandes de fret</h2>
            {!historique.ok ? (
              <p role="alert">Impossible de charger vos demandes pour le moment.</p>
            ) : historique.donnees.length ? (
              <ul>
                {historique.donnees.map((d) => (
                  <li key={d.reference}>
                    <strong>{d.reference}</strong> · {d.origine} → {d.destination} · {etatsFret[d.etat]}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Aucune demande envoyée.</p>
            )}
          </section>
        )}
      </main>
    </>
  );
}
