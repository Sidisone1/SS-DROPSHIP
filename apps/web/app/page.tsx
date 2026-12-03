import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { GrilleProduits, ListeCategories } from '../composants/Catalogue';
import { EnTete } from '../composants/EnTete';
import { Icone } from '../composants/Icone';
import { lireCategories, rechercherProduits } from '../lib/donnees-catalogue';

const MODES = [
  { cle: 'directe', icone: 'link' },
  { cle: 'recherche', icone: 'camera' },
  { cle: 'negociation', icone: 'deal' },
] as const;

/** Accueil (US-CAT-01) : catégories et produits mis en avant viennent du back-office ; une catégorie vide n'apparaît pas. */
export default async function Accueil() {
  const t = traducteur('fr');
  const [categories, produits] = await Promise.all([lireCategories(), rechercherProduits(new URLSearchParams())]);
  const aLaUne = (produits ?? []).filter((p) => p.misEnAvant).slice(0, 8);
  return (
    <>
      <EnTete t={t} />
      <main className="conteneur">
        <section className="hero">
          <h1>{t('app.slogan')}</h1>
          <search>
            <form className="recherche" action="/recherche">
              <Icone nom="search" libelle="" taille={28} />
              <input
                name="q"
                type="search"
                placeholder={t('accueil.recherche.placeholder')}
                aria-label={t('accueil.recherche.placeholder')}
              />
            </form>
          </search>
        </section>

        {categories?.length ? (
          <section aria-labelledby="titre-categories">
            <h2 id="titre-categories">{t('catalogue.categories.titre')}</h2>
            <ListeCategories categories={categories} />
          </section>
        ) : null}

        {aLaUne.length ? (
          <section aria-labelledby="titre-une">
            <h2 id="titre-une">{t('catalogue.misEnAvant.titre')}</h2>
            <GrilleProduits produits={aLaUne} />
          </section>
        ) : null}

        <p>
          <Link href="/fournisseurs">{t('fournisseurs.titre')}</Link>
        </p>

        <section aria-labelledby="titre-modes">
          <h2 id="titre-modes">{t('accueil.modes.titre')}</h2>
          <div className="grille-modes">
            {MODES.map(({ cle, icone }) => (
              <article key={cle} className="carte">
                <Icone nom={icone} libelle="" />
                <h3>{t(`accueil.modes.${cle}`)}</h3>
                <p>{t(`accueil.modes.${cle}.detail`)}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <Link className="chat-flottant" href="/support" aria-label={t('chat.ouvrir')}>
        <Icone nom="chat" libelle="" taille={36} />
      </Link>
    </>
  );
}
