import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CadreAdmin } from '../../../../composants/CadreAdmin';
import { ChampsFournisseur } from '../../../../composants/catalogue/Champs';
import { BadgeEtat, BoutonsEtat, Onglets } from '../../../../composants/catalogue/Elements';
import { Formulaire } from '../../../../composants/Formulaire';
import { exigerRole } from '../../../../lib/acces';
import { type FournisseurAdmin, lireAdmin } from '../../../../lib/donnees-catalogue';
import { modifierFournisseur } from '../../actions';

export default async function ModifierFournisseur({ params }: { params: Promise<{ id: string }> }) {
  const t = traducteur('fr');
  const personnel = await exigerRole('admin');
  const { id } = await params;
  const fournisseur = await lireAdmin<FournisseurAdmin>(`fournisseurs/${encodeURIComponent(id)}`, personnel.jeton);
  if (!fournisseur) notFound();
  return (
    <CadreAdmin personnel={personnel} actif="catalogue">
      <h1>{fournisseur.nom}</h1>
      <Onglets actif="fournisseurs" />
      <p>
        <Link href="/catalogue/fournisseurs">← {t('admin.catalogue.retour')}</Link>
      </p>
      <div className="ligne-etat">
        <BadgeEtat etat={fournisseur.etat} />
        <BoutonsEtat type="fournisseurs" id={fournisseur.id} etat={fournisseur.etat} />
      </div>
      <section className="carte bloc">
        <h2>{t('admin.catalogue.modifier')}</h2>
        <Formulaire action={modifierFournisseur} bouton={t('admin.catalogue.enregistrer')}>
          <input type="hidden" name="id" value={fournisseur.id} />
          <ChampsFournisseur valeurs={fournisseur} />
        </Formulaire>
      </section>
    </CadreAdmin>
  );
}
