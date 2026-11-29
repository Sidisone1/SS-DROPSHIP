import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CadreAdmin } from '../../../../composants/CadreAdmin';
import { ChampsProduit } from '../../../../composants/catalogue/Champs';
import { BadgeEtat, BoutonsEtat, Onglets } from '../../../../composants/catalogue/Elements';
import { Formulaire } from '../../../../composants/Formulaire';
import { exigerRole } from '../../../../lib/acces';
import {
  type CategorieAdmin,
  type FournisseurAdmin,
  lireAdmin,
  type ProduitAdmin,
} from '../../../../lib/donnees-catalogue';
import { modifierProduit } from '../../actions';

/** Modification d'un produit : l'état ne change pas ici, seulement via les boutons de validation. */
export default async function ModifierProduit({ params }: { params: Promise<{ id: string }> }) {
  const t = traducteur('fr');
  const personnel = await exigerRole('admin');
  const { id } = await params;
  const [produit, categories, fournisseurs] = await Promise.all([
    lireAdmin<ProduitAdmin>(`produits/${encodeURIComponent(id)}`, personnel.jeton),
    lireAdmin<CategorieAdmin[]>('categories', personnel.jeton),
    lireAdmin<FournisseurAdmin[]>('fournisseurs', personnel.jeton),
  ]);
  if (!produit) notFound();
  return (
    <CadreAdmin personnel={personnel} actif="catalogue">
      <h1>{produit.titre}</h1>
      <Onglets actif="produits" />
      <p>
        <Link href="/catalogue/produits">← {t('admin.catalogue.retour')}</Link>
      </p>
      <div className="ligne-etat">
        <BadgeEtat etat={produit.etat} />
        <BoutonsEtat type="produits" id={produit.id} etat={produit.etat} />
      </div>
      <section className="carte bloc">
        <h2>{t('admin.catalogue.modifier')}</h2>
        <Formulaire action={modifierProduit} bouton={t('admin.catalogue.enregistrer')}>
          <input type="hidden" name="id" value={produit.id} />
          <ChampsProduit
            valeurs={produit}
            categories={(categories ?? []).map((c) => ({ id: c.id, libelle: c.slug }))}
            fournisseurs={(fournisseurs ?? []).map((f) => ({
              id: f.id,
              libelle: `${f.nom} (${t(`validation.${f.etat}`)})`,
            }))}
          />
        </Formulaire>
      </section>
    </CadreAdmin>
  );
}
