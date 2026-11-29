import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { basculerFavori } from '../app/catalogue-actions';
import {
  afficherPrix,
  type CategoriePublique,
  iconeCategorie,
  imageAffichable,
  libelleCategorie,
  nomPays,
  type ProduitPublic,
} from '../lib/catalogue';
import { Icone } from './Icone';

const t = traducteur('fr');

/** Visuel du produit : image https si disponible, sinon l'icône de sa catégorie (pas de photo inventée). */
export function VisuelProduit({ produit, taille = 96 }: { produit: ProduitPublic; taille?: number }) {
  const image = produit.medias.find(imageAffichable);
  return (
    <div className="visuel-produit">
      {image ? (
        // biome-ignore lint/performance/noImgElement: médias externes, domaine non encore fixé (service de médias à venir).
        <img src={image} alt="" loading="lazy" />
      ) : (
        <Icone nom={iconeCategorie(produit.categorie.slug)} libelle="" taille={taille} />
      )}
    </div>
  );
}

export function CarteProduit({ produit }: { produit: ProduitPublic }) {
  return (
    <article className="carte-produit">
      <Link href={`/produits/${produit.id}`} className="carte-produit-lien">
        <VisuelProduit produit={produit} />
        <h3>{produit.titre}</h3>
      </Link>
      <p className="prix">{afficherPrix(produit.prixIndicatif)}</p>
      {produit.prixIndicatif ? <p className="mention-prix">{produit.mentionPrix}</p> : null}
      <p className="note">
        {libelleCategorie(produit.categorie)} · {nomPays(produit.origine)}
      </p>
    </article>
  );
}

export function GrilleProduits({ produits }: { produits: ProduitPublic[] }) {
  return (
    <div className="grille-produits">
      {produits.map((p) => (
        <CarteProduit key={p.id} produit={p} />
      ))}
    </div>
  );
}

export function ListeCategories({ categories, active }: { categories: CategoriePublique[]; active?: string }) {
  return (
    <ul className="categories">
      {categories.map((c) => (
        <li key={c.id}>
          <Link
            href={`/recherche?categorie=${c.slug}`}
            className="categorie"
            aria-current={c.slug === active ? 'page' : undefined}
          >
            <Icone nom={iconeCategorie(c.slug)} libelle="" taille={40} />
            <span>{libelleCategorie(c)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Le cœur (US-CAT-04) : formulaire serveur, fonctionne sans JavaScript. */
export function BoutonFavori({
  produitId,
  estFavori,
  retour,
}: {
  produitId: string;
  estFavori: boolean;
  retour: string;
}) {
  const libelle = estFavori ? t('catalogue.favori.retirer') : t('catalogue.favori.ajouter');
  return (
    <form action={basculerFavori}>
      <input type="hidden" name="produitId" value={produitId} />
      <input type="hidden" name="action" value={estFavori ? 'retirer' : 'ajouter'} />
      <input type="hidden" name="retour" value={retour} />
      <button type="submit" className={`bouton-favori${estFavori ? ' actif' : ''}`} aria-pressed={estFavori}>
        <Icone nom="heart" libelle="" taille={28} />
        <span>{libelle}</span>
      </button>
    </form>
  );
}
