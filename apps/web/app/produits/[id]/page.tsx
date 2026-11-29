import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BoutonFavori, VisuelProduit } from '../../../composants/Catalogue';
import { EnTete } from '../../../composants/EnTete';
import { afficherPrix, libelleCategorie, nomPays, variantesListe } from '../../../lib/catalogue';
import { lireFavoris, lireProduit } from '../../../lib/donnees-catalogue';
import { lireJetons } from '../../../lib/session';

/** Fiche produit (US-CAT-03) : le prix est toujours présenté comme indicatif, confirmé par devis. */
export default async function FicheProduit({ params }: { params: Promise<{ id: string }> }) {
  const t = traducteur('fr');
  const { id } = await params;
  const produit = await lireProduit(id);
  if (produit === 'introuvable') notFound();
  if (!produit) throw new Error('API catalogue indisponible');
  const { acces } = await lireJetons();
  const favoris = acces ? await lireFavoris(acces) : null;
  const estFavori = Array.isArray(favoris) && favoris.some((f) => f.id === produit.id);
  const variantes = variantesListe(produit.variantes);
  return (
    <>
      <EnTete t={t} />
      <main className="conteneur">
        <p>
          <Link href={`/recherche?categorie=${produit.categorie.slug}`}>← {t('catalogue.fiche.retour')}</Link>
        </p>
        <div className="fiche">
          <VisuelProduit produit={produit} taille={160} />
          <div className="fiche-infos">
            <p className="note">{libelleCategorie(produit.categorie)}</p>
            <h1>{produit.titre}</h1>
            <p className="prix grand">{afficherPrix(produit.prixIndicatif)}</p>
            {produit.prixIndicatif ? <p className="mention-prix">{produit.mentionPrix}</p> : null}
            {produit.description ? <p>{produit.description}</p> : null}
            {variantes.length ? (
              <>
                <h2>{t('catalogue.fiche.variantes')}</h2>
                <ul className="variantes">
                  {variantes.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
              </>
            ) : null}
            <dl className="details">
              <dt>{t('catalogue.fiche.origine')}</dt>
              <dd>{nomPays(produit.origine)}</dd>
              <dt>{t('catalogue.fiche.delai')}</dt>
              <dd>
                {produit.delaiEstimeJours === null
                  ? t('catalogue.fiche.delaiInconnu')
                  : t('catalogue.fiche.delaiJours', { n: String(produit.delaiEstimeJours) })}
              </dd>
              {produit.fournisseur ? (
                <>
                  <dt>{t('catalogue.fiche.fournisseur')}</dt>
                  <dd>{produit.fournisseur.nom}</dd>
                </>
              ) : null}
            </dl>
            <BoutonFavori produitId={produit.id} estFavori={estFavori} retour={`/produits/${produit.id}`} />
          </div>
        </div>
      </main>
    </>
  );
}
