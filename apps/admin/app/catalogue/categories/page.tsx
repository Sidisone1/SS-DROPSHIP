import { traducteur } from '@ss-dropship/i18n';
import { CadreAdmin } from '../../../composants/CadreAdmin';
import { Onglets } from '../../../composants/catalogue/Elements';
import { Formulaire } from '../../../composants/Formulaire';
import { exigerRole } from '../../../lib/acces';
import { type CategorieAdmin, lireAdmin } from '../../../lib/donnees-catalogue';
import { creerCategorie, modifierCategorie } from '../actions';

function ChampsCategorie({ valeurs, categories }: { valeurs?: CategorieAdmin; categories: CategorieAdmin[] }) {
  const t = traducteur('fr');
  return (
    <>
      <div className="deux-colonnes">
        <label>
          {t('admin.catalogue.champ.slug')}
          <input name="slug" required maxLength={60} defaultValue={valeurs?.slug} />
        </label>
        <label>
          {t('admin.catalogue.champ.libelle')}
          <input name="cleLibelle" required maxLength={120} defaultValue={valeurs?.cleLibelle} />
        </label>
      </div>
      <div className="deux-colonnes">
        <label>
          {t('admin.catalogue.champ.ordre')}
          <input name="ordre" inputMode="numeric" defaultValue={valeurs?.ordre ?? 0} />
        </label>
        <label>
          {t('admin.catalogue.champ.parent')}
          <select name="parentId" defaultValue={valeurs?.parentId ?? ''}>
            <option value="">{t('admin.catalogue.aucune')}</option>
            {categories
              .filter((c) => c.id !== valeurs?.id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.slug}
                </option>
              ))}
          </select>
        </label>
      </div>
    </>
  );
}

/** Catégories : une catégorie sans produit visible n'apparaît pas côté client (US-CAT-01). */
export default async function Categories() {
  const t = traducteur('fr');
  const personnel = await exigerRole('admin');
  const categories = (await lireAdmin<CategorieAdmin[]>('categories', personnel.jeton)) ?? [];
  return (
    <CadreAdmin personnel={personnel} actif="catalogue">
      <h1>{t('admin.catalogue.titre')}</h1>
      <Onglets actif="categories" />
      {categories.length ? (
        <div className="liste-cartes">
          {categories.map((c) => (
            <details key={c.id} className="carte">
              <summary>
                <strong>{c.slug}</strong> · {c.cleLibelle} · {t('admin.catalogue.nombreProduits')} : {c.nombreProduits}
              </summary>
              <Formulaire action={modifierCategorie} bouton={t('admin.catalogue.enregistrer')}>
                <input type="hidden" name="id" value={c.id} />
                <ChampsCategorie valeurs={c} categories={categories} />
              </Formulaire>
            </details>
          ))}
        </div>
      ) : (
        <p className="note">{t('admin.catalogue.vide')}</p>
      )}
      <section className="carte bloc">
        <h2>{t('admin.catalogue.nouveau')}</h2>
        <Formulaire action={creerCategorie} bouton={t('admin.catalogue.enregistrer')}>
          <ChampsCategorie categories={categories} />
        </Formulaire>
      </section>
    </CadreAdmin>
  );
}
