import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { inscrire } from '../actions';
import { FormulaireInscription } from './FormulaireInscription';

/** Inscription (US-AUT-01) : le code de parrainage est facultatif et prérempli par le lien partagé (D-005). */
export default async function Inscription({ searchParams }: { searchParams: Promise<{ parrain?: string }> }) {
  const t = traducteur('fr');
  const { parrain } = await searchParams;
  return (
    <>
      <header className="en-tete-secondaire">
        <Link href="/" className="retour" aria-label="Retour à l'accueil">
          ←
        </Link>
        <h1>{t('auth.inscription.titre')}</h1>
        <div className="frise-bogolan" aria-hidden="true" />
      </header>
      <main className="conteneur etroit">
        <FormulaireInscription action={inscrire} parrain={parrain} />
        <p className="note centre" style={{ marginTop: 'var(--ss-espace-l)' }}>
          {t('auth.dejaUnCompte')}{' '}
          <Link href="/connexion">{t('auth.connexion.titre')}</Link>
        </p>
      </main>
    </>
  );
}
