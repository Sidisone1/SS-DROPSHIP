import { traducteur } from '@ss-dropship/i18n';
import { redirect } from 'next/navigation';
import { BoutonFavori, CarteProduit } from '../../composants/Catalogue';
import { EnTete } from '../../composants/EnTete';
import { lireFavoris } from '../../lib/donnees-catalogue';
import { lireJetons } from '../../lib/session';

/** Mes favoris (US-CAT-04), partagés avec l'application car stockés côté API. */
export default async function Favoris() {
  const t = traducteur('fr');
  const { acces, rafraichissement } = await lireJetons();
  if (!acces) redirect(rafraichissement ? '/session/rafraichir?suite=/favoris' : '/connexion?suite=/favoris');
  const favoris = await lireFavoris(acces);
  if (favoris === 'session') redirect('/session/rafraichir?suite=/favoris');
  if (favoris === null) throw new Error('API catalogue indisponible');
  return (
    <>
      <EnTete t={t} />
      <main className="conteneur">
        <h1>{t('catalogue.favoris.titre')}</h1>
        {favoris.length ? (
          <div className="grille-produits">
            {favoris.map((p) => (
              <div key={p.id} className="favori">
                <CarteProduit produit={p} />
                <BoutonFavori produitId={p.id} estFavori retour="/favoris" />
              </div>
            ))}
          </div>
        ) : (
          <p className="info">{t('catalogue.favoris.vide')}</p>
        )}
      </main>
    </>
  );
}
