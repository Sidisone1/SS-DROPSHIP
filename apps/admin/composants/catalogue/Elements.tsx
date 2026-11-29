import { traducteur } from '@ss-dropship/i18n';
import type { EtatValidation } from '@ss-dropship/types';
import Link from 'next/link';
import { changerEtat } from '../../app/catalogue/actions';
import { actionsEtat, TYPES_CATALOGUE, type TypeCatalogue } from '../../lib/catalogue';

const t = traducteur('fr');

export function Onglets({ actif }: { actif: TypeCatalogue }) {
  return (
    <nav className="onglets" aria-label={t('admin.catalogue.titre')}>
      {TYPES_CATALOGUE.map((type) => (
        <Link key={type} href={`/catalogue/${type}`} aria-current={type === actif ? 'page' : undefined}>
          {t(`admin.catalogue.${type}`)}
        </Link>
      ))}
    </nav>
  );
}

export function FiltreEtat({ type, actif }: { type: TypeCatalogue; actif?: EtatValidation }) {
  const etats: (EtatValidation | undefined)[] = [undefined, 'a_valider', 'valide', 'masque'];
  return (
    <p className="filtres">
      {etats.map((e) => (
        <Link
          key={e ?? 'tous'}
          href={e ? `/catalogue/${type}?etat=${e}` : `/catalogue/${type}`}
          aria-current={e === actif ? 'true' : undefined}
        >
          {e ? t(`validation.${e}`) : t('admin.catalogue.tous')}
        </Link>
      ))}
    </p>
  );
}

export function BadgeEtat({ etat }: { etat: EtatValidation }) {
  return <span className={`badge badge-${etat}`}>{t(`validation.${etat}`)}</span>;
}

/** Un bouton par transition permise ; rien d'autre n'est proposé. */
export function BoutonsEtat({
  type,
  id,
  etat,
}: {
  type: 'produits' | 'fournisseurs';
  id: string;
  etat: EtatValidation;
}) {
  return (
    <div className="actions-etat">
      {actionsEtat(etat).map((vers) => (
        <form key={vers} action={changerEtat}>
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="etat" value={vers} />
          <button type="submit" className={`bouton-petit ${vers === 'valide' ? 'bouton-petit-principal' : ''}`}>
            {t(`validation.action.${vers}`)}
          </button>
        </form>
      ))}
    </div>
  );
}
