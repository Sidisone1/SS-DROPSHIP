import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { CadreAdmin } from '../../../composants/CadreAdmin';
import { ChampsFournisseur } from '../../../composants/catalogue/Champs';
import { BadgeEtat, BoutonsEtat, FiltreEtat, Onglets } from '../../../composants/catalogue/Elements';
import { Formulaire } from '../../../composants/Formulaire';
import { exigerRole } from '../../../lib/acces';
import { messageErreurEtat } from '../../../lib/catalogue';
import { etatDepuisRecherche, type FournisseurAdmin, lireAdmin } from '../../../lib/donnees-catalogue';
import { creerFournisseur } from '../actions';

/** Fournisseurs (US-CAT-06) : un fournisseur reste invisible côté client tant qu'il n'est pas validé. */
export default async function Fournisseurs({
  searchParams,
}: {
  searchParams: Promise<{ etat?: string; erreur?: string }>;
}) {
  const t = traducteur('fr');
  const personnel = await exigerRole('admin');
  const { etat: brut, erreur } = await searchParams;
  const etat = etatDepuisRecherche(brut);
  const fournisseurs = await lireAdmin<FournisseurAdmin[]>(
    `fournisseurs${etat ? `?etat=${etat}` : ''}`,
    personnel.jeton,
  );
  const alerte = messageErreurEtat(erreur);
  return (
    <CadreAdmin personnel={personnel} actif="catalogue">
      <h1>{t('admin.catalogue.titre')}</h1>
      <Onglets actif="fournisseurs" />
      <p className="note">{t('admin.catalogue.regle')}</p>
      {alerte ? (
        <p className="alerte" role="alert">
          {alerte}
        </p>
      ) : null}
      <FiltreEtat type="fournisseurs" actif={etat} />
      {fournisseurs?.length ? (
        <table className="tableau">
          <thead>
            <tr>
              <th>{t('admin.catalogue.champ.nom')}</th>
              <th>{t('admin.catalogue.champ.pays')}</th>
              <th>{t('admin.catalogue.champ.categories')}</th>
              <th>{t('admin.catalogue.champ.delai')}</th>
              <th>{t('admin.catalogue.etat')}</th>
              <th>{t('admin.catalogue.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {fournisseurs.map((f) => (
              <tr key={f.id}>
                <td>
                  <Link href={`/catalogue/fournisseurs/${f.id}`}>{f.nom}</Link>
                </td>
                <td>{[f.paysOrigine, f.ville].filter(Boolean).join(' · ')}</td>
                <td>{f.categories.join(', ') || '—'}</td>
                <td>{f.delaiMoyenJours ?? '—'}</td>
                <td>
                  <BadgeEtat etat={f.etat} />
                </td>
                <td>
                  <BoutonsEtat type="fournisseurs" id={f.id} etat={f.etat} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="note">{t('admin.catalogue.vide')}</p>
      )}
      <section className="carte bloc">
        <h2>{t('admin.catalogue.nouveau')}</h2>
        <Formulaire action={creerFournisseur} bouton={t('admin.catalogue.enregistrer')}>
          <ChampsFournisseur />
        </Formulaire>
      </section>
    </CadreAdmin>
  );
}
