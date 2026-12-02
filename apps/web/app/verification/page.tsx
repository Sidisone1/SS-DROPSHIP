import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { verifier } from '../actions';
import { SaisieOtp } from './SaisieOtp';

/** Vérification du contact (US-AUT-02). */
export default async function Verification({
  searchParams,
}: {
  searchParams: Promise<{ u?: string; canal?: string; avertissement?: string }>;
}) {
  const t = traducteur('fr');
  const { u, canal, avertissement } = await searchParams;
  if (!u) redirect('/inscription');
  const canalOtp: 'sms' | 'email' = canal === 'email' ? 'email' : 'sms';
  return (
    <>
      <header className="en-tete-secondaire">
        <Link href="/inscription" className="retour" aria-label="Retour à l'inscription">
          ←
        </Link>
        <h1>{t('auth.verification.titre')}</h1>
        <div className="frise-bogolan" aria-hidden="true" />
      </header>
      <main className="conteneur etroit">
        {avertissement ? (
          <p className="alerte" role="alert">
            {t('auth.parrainage.invalide')}
          </p>
        ) : null}
        <SaisieOtp action={verifier} utilisateurId={u} canal={canalOtp} />
        <p className="note centre" style={{ marginTop: 'var(--ss-espace-l)' }}>
          <Link href="/inscription">Mauvaise adresse ? Revenir à l&apos;inscription</Link>
        </p>
      </main>
    </>
  );
}
