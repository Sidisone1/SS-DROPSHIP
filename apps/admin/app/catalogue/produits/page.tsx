import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { CadreAdmin } from '../../../composants/CadreAdmin';
import { ChampsProduit } from '../../../composants/catalogue/Champs';
import { BadgeEtat, BoutonsEtat, FiltreEtat, Onglets } from '../../../composants/catalogue/Elements';
import { Formulaire } from '../../../composants/Formulaire';
import { exigerRole } from '../../../lib/acces';
import { afficherMontant, messageErreurEtat } from '../../../lib/catalogue';
import {
  type CategorieAdmin,
  etatDepuisRecherche,
  type FournisseurAdmin,
  lireAdmin,
  type ProduitAdmin,
} from '../../../lib/donnees-catalogue';
import { creerProduit } from '../actions';

/** Produits du catalogue (US-CAT-06) : liste filtrable, changement d'état, création « à valider ». */
export default async function Produits({
  searchParams,
}: {
  searchParams: Promise<{ etat?: string; q?: string; erreur?: string }>;
}) {
  const t = traducteur('fr');
  const personnel = await exigerRole('admin');
  const { etat: brut, q, erreur } = await searchParams;
  const etat = etatDepuisRecherche(brut);
  const requete = new URLSearchParams({ ...(etat ? { etat } : {}), ...(q?.trim() ? { q: q.trim() } : {}) });
  const [produits, categories, fournisseurs] = await Promise.all([
    lireAdmin<ProduitAdmin[]>(`produits${requete.size ? `?${requete}` : ''}`, personnel.jeton),
    lireAdmin<CategorieAdmin[]>('categories', personnel.jeton),
    lireAdmin<FournisseurAdmin[]>('fournisseurs', personnel.jeton),
  ]);
  const nomCategorie = new Map((categories ?? []).map((c) => [c.id, c.slug]));
  const fournisseurParId = new Map((fournisseurs ?? []).map((f) => [f.id, f]));
  const alerte = messageErreurEtat(erreur);
  return (
    <CadreAdmin personnel={personnel} actif="catalogue">
      <h1>{t('admin.catalogue.titre')}</h1>
      <Onglets actif="produits" />
      <p className="note">{t('admin.catalogue.regle')}</p>
      {alerte ? (
        <p className="alerte" role="alert">
          {alerte}
        </p>
      ) : null}
      <search>
        <form className="recherche">
          {etat ? <input type="hidden" name="etat" value={etat} /> : null}
          <input name="q" type="search" defaultValue={q ?? ''} aria-label={t('admin.catalogue.rechercher')} />
          <button type="submit" className="bouton-petit">
            {t('admin.catalogue.rechercher')}
          </button>
        </form>
      </search>
      <FiltreEtat type="produits" actif={etat} />
      {produits?.length ? (
        <table className="tableau">
          <thead>
            <tr>
              <th>{t('admin.catalogue.champ.titre')}</th>
              <th>{t('admin.catalogue.champ.categorie')}</th>
              <th>{t('admin.catalogue.champ.fournisseur')}</th>
              <th>{t('admin.catalogue.colonnePrix')}</th>
              <th>{t('admin.catalogue.etat')}</th>
              <th>{t('admin.catalogue.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {produits.map((p) => {
              const f = p.fournisseurId ? fournisseurParId.get(p.fournisseurId) : undefined;
              return (
                <tr key={p.id}>
                  <td>
                    <Link href={`/catalogue/produits/${p.id}`}>{p.titre}</Link>
                    {p.misEnAvant ? (
                      <span className="etiquette" title={t('admin.catalogue.misEnAvant')}>
                        <span aria-hidden="true">★</span>
                        <span className="visuellement-cache">{t('admin.catalogue.misEnAvant')}</span>
                      </span>
                    ) : null}
                  </td>
                  <td>{nomCategorie.get(p.categorieId) ?? '—'}</td>
                  <td>
                    {f ? (
                      <>
                        {f.nom} <BadgeEtat etat={f.etat} />
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{afficherMontant(p.prixIndicatif, p.devise)}</td>
                  <td>
                    <BadgeEtat etat={p.etat} />
                  </td>
                  <td>
                    <BoutonsEtat type="produits" id={p.id} etat={p.etat} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="note">{t('admin.catalogue.vide')}</p>
      )}
      <section className="carte bloc">
        <h2>{t('admin.catalogue.nouveau')}</h2>
        {categories?.length && fournisseurs?.length ? (
          <Formulaire action={creerProduit} bouton={t('admin.catalogue.enregistrer')}>
            <ChampsProduit
              categories={categories.map((c) => ({ id: c.id, libelle: c.slug }))}
              fournisseurs={fournisseurs.map((f) => ({ id: f.id, libelle: `${f.nom} (${t(`validation.${f.etat}`)})` }))}
            />
          </Formulaire>
        ) : (
          <p className="note">{t('admin.catalogue.prerequis')}</p>
        )}
      </section>
    </CadreAdmin>
  );
}
