import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { EnTete } from '../../composants/EnTete';
import { libelleCategorie } from '../../lib/catalogue';
import { lireCategories, lireFournisseurs } from '../../lib/donnees-catalogue';

type Parametres = Record<string, string | string[] | undefined>;
const nomsPays = new Intl.DisplayNames('fr', { type: 'region' });
const nomPays = (code: string) => (/^[A-Z]{2}$/.test(code) ? (nomsPays.of(code) ?? code) : code);

export default async function Annuaire({ searchParams }: { searchParams: Promise<Parametres> }) {
  const saisie = await searchParams;
  const filtre = (nom: string, motif: RegExp) => {
    const valeur = saisie[nom];
    return typeof valeur === 'string' && motif.test(valeur) ? valeur : '';
  };
  const pays = filtre('pays', /^[A-Za-z]{2}$/).toUpperCase();
  const categorie = filtre('categorie', /^[a-z0-9-]{1,100}$/);
  const delaiMax = filtre('delaiMax', /^\d{1,4}$/);
  const parametres = new URLSearchParams();
  for (const [cle, valeur] of Object.entries({ pays, categorie, delaiMax })) {
    if (valeur) parametres.set(cle, valeur);
  }
  const [tous, categories, filtres] = await Promise.all([
    lireFournisseurs(),
    lireCategories(),
    parametres.size ? lireFournisseurs(parametres) : undefined,
  ]);
  const fournisseurs = parametres.size ? filtres : tous;
  const paysDisponibles = [...new Set([...(tous ?? []).map((f) => f.paysOrigine), ...(pays ? [pays] : [])])].sort(
    (a, b) => nomPays(a).localeCompare(nomPays(b), 'fr'),
  );
  const etiquettes = new Map((categories ?? []).map((c) => [c.slug, libelleCategorie(c)]));
  const nomCategorie = (slug: string) => etiquettes.get(slug) ?? libelleCategorie({ slug, libelle: '' });
  const categoriesDisponibles = [
    ...new Set([...(tous ?? []).flatMap((f) => f.categories), ...(categorie ? [categorie] : [])]),
  ].sort((a, b) => nomCategorie(a).localeCompare(nomCategorie(b), 'fr'));
  const t = traducteur('fr');

  return (
    <>
      <EnTete t={t} />
      <main className="conteneur">
        <h1>{t('fournisseurs.titre')}</h1>
        <form className="filtres" action="/fournisseurs">
          <label>
            {t('fournisseurs.pays')}
            <select name="pays" defaultValue={pays}>
              <option value="">{t('fournisseurs.tousPays')}</option>
              {paysDisponibles.map((code) => (
                <option key={code} value={code}>
                  {nomPays(code)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('catalogue.filtre.categorie')}
            <select name="categorie" defaultValue={categorie}>
              <option value="">{t('catalogue.filtre.toutes')}</option>
              {categoriesDisponibles.map((slug) => (
                <option key={slug} value={slug}>
                  {nomCategorie(slug)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('fournisseurs.delaiMax')}
            <input name="delaiMax" type="text" inputMode="numeric" pattern="[0-9]{1,4}" defaultValue={delaiMax} />
          </label>
          <button type="submit" className="bouton bouton-principal">
            {t('catalogue.filtre.appliquer')}
          </button>
        </form>
        {parametres.size > 0 && <Link href="/fournisseurs">{t('fournisseurs.effacer')}</Link>}
        {!fournisseurs ? (
          <p className="alerte" role="alert">
            {t('fournisseurs.indisponible')}
          </p>
        ) : fournisseurs.length === 0 ? (
          <p className="info" role="status">
            {t('fournisseurs.aucun')}
          </p>
        ) : (
          <ul className="grille-produits annuaire-fournisseurs">
            {fournisseurs.map((f) => (
              <li className="carte" key={f.id}>
                <h2>{f.nom}</h2>
                <p>{nomPays(f.paysOrigine)}</p>
                {f.categories.length > 0 && <p>{f.categories.map(nomCategorie).join(' · ')}</p>}
                <p>
                  {f.delaiMoyenJours === null
                    ? t('fournisseurs.delaiInconnu')
                    : t('fournisseurs.delai', { jours: String(f.delaiMoyenJours) })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
