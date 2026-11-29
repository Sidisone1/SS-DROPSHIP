import { traducteur } from '@ss-dropship/i18n';
import { GrilleProduits, ListeCategories } from '../../composants/Catalogue';
import { EnTete } from '../../composants/EnTete';
import { Icone } from '../../composants/Icone';
import { analyserRecherche, type FiltresSaisis, libelleCategorie, parametresRecherche } from '../../lib/catalogue';
import { lireCategories, rechercherProduits } from '../../lib/donnees-catalogue';

/** Recherche par nom ou lien (US-CAT-02), filtres par catégorie et prix. */
export default async function Recherche({ searchParams }: { searchParams: Promise<FiltresSaisis> }) {
  const t = traducteur('fr');
  const saisie = await searchParams;
  const analyse = analyserRecherche(saisie.q);
  const parametres = parametresRecherche({ ...saisie, q: analyse.type === 'texte' ? analyse.terme : undefined });
  const estLien = analyse.type === 'lien' || analyse.type === 'lienRefuse';
  const [categories, produits] = await Promise.all([
    lireCategories(),
    estLien ? Promise.resolve([]) : rechercherProduits(parametres),
  ]);
  return (
    <>
      <EnTete t={t} />
      <main className="conteneur">
        <h1>{t('catalogue.recherche.titre')}</h1>
        <search>
          <form className="recherche" action="/recherche">
            <Icone nom="search" libelle="" taille={28} />
            <input
              name="q"
              type="search"
              defaultValue={saisie.q ?? ''}
              placeholder={t('accueil.recherche.placeholder')}
              aria-label={t('accueil.recherche.placeholder')}
            />
            {saisie.categorie ? <input type="hidden" name="categorie" value={saisie.categorie} /> : null}
          </form>
        </search>

        {analyse.type === 'lien' ? (
          <section className="carte carte-lien" aria-live="polite">
            <Icone nom="link" libelle="" />
            <h2>{t('catalogue.lien.reconnu', { site: analyse.site })}</h2>
            <p>{t('catalogue.lien.commande')}</p>
            <p className="note">{analyse.url}</p>
          </section>
        ) : null}
        {analyse.type === 'lienRefuse' ? (
          <p className="alerte" role="alert">
            {analyse.message}
          </p>
        ) : null}

        {!estLien ? (
          <>
            {categories?.length ? <ListeCategories categories={categories} active={saisie.categorie} /> : null}
            <form className="filtres" action="/recherche">
              {analyse.type === 'texte' ? <input type="hidden" name="q" value={analyse.terme} /> : null}
              <label>
                {t('catalogue.filtre.categorie')}
                <select name="categorie" defaultValue={saisie.categorie ?? ''}>
                  <option value="">{t('catalogue.filtre.toutes')}</option>
                  {(categories ?? []).map((c) => (
                    <option key={c.id} value={c.slug}>
                      {libelleCategorie(c)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('catalogue.filtre.prixMin')}
                <input name="prixMin" inputMode="numeric" defaultValue={saisie.prixMin ?? ''} />
              </label>
              <label>
                {t('catalogue.filtre.prixMax')}
                <input name="prixMax" inputMode="numeric" defaultValue={saisie.prixMax ?? ''} />
              </label>
              <button type="submit" className="bouton bouton-principal">
                {t('catalogue.filtre.appliquer')}
              </button>
            </form>
            {produits === null ? (
              <p className="alerte" role="alert">
                {t('catalogue.indisponible')}
              </p>
            ) : produits.length ? (
              <>
                <p className="note" role="status">
                  {t('catalogue.recherche.resultats', { n: String(produits.length) })}
                </p>
                <GrilleProduits produits={produits} />
              </>
            ) : (
              <p className="info" role="status">
                {t('catalogue.recherche.aucun')}
              </p>
            )}
          </>
        ) : null}
      </main>
    </>
  );
}
