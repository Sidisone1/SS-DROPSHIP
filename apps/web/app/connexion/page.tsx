import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { Formulaire } from '../../composants/Formulaire';
import { connecter } from '../actions';

/** Connexion (US-AUT-03). */
export default async function Connexion({
  searchParams,
}: {
  searchParams: Promise<{ verifie?: string; reinitialise?: string; expire?: string }>;
}) {
  const t = traducteur('fr');
  const { verifie, reinitialise, expire } = await searchParams;
  const info = verifie
    ? t('auth.verification.ok')
    : reinitialise
      ? t('auth.reinitialisation.ok')
      : expire
        ? t('erreur.sessionExpiree')
        : null;
  return (
    <div className="page-pleine">
      <Link href="/" className="logo-pleine" aria-label="SS DROPSHIP — Retour à l'accueil">
        <span className="marque">SS</span>
        <span>DROPSHIP</span>
      </Link>

      <div className="formulaire" style={{ width: '100%', maxWidth: '440px' }}>
        <h1 style={{ textAlign: 'center', marginBottom: 'var(--ss-espace-xs)' }}>
          Bon retour&nbsp;!
        </h1>
        <p className="sous-titre">Connectez-vous à votre espace SS&nbsp;DROPSHIP</p>

        {info ? (
          <p className="info" role="status">
            {info}
          </p>
        ) : null}

        <Formulaire action={connecter} bouton={t('auth.bouton.connexion')}>
          <label>
            {t('auth.champ.identifiant')}
            <div className="champ-avec-icone">
              <span className="icone-champ">
                <img src="/icones/user.png" alt="" width={20} height={20} />
              </span>
              <input name="identifiant" autoComplete="username" required placeholder="Téléphone ou email" />
            </div>
          </label>
          <label>
            {t('auth.champ.motDePasse')}
            <div className="champ-avec-icone">
              <span className="icone-champ">
                <img src="/icones/lock.png" alt="" width={20} height={20} />
              </span>
              <input name="motDePasse" type="password" autoComplete="current-password" required />
            </div>
          </label>
          <p className="note" style={{ textAlign: 'right', marginTop: 'calc(-1 * var(--ss-espace-s))' }}>
            <Link href="/mot-de-passe-oublie">{t('auth.motDePasseOublie')}</Link>
          </p>
        </Formulaire>

        <div className="diviseur-ou" style={{ marginTop: 'var(--ss-espace-l)' }}>
          ou
        </div>

        <Link href="/inscription" className="bouton bouton-contour" style={{ display: 'block', textAlign: 'center', marginTop: 'var(--ss-espace-m)' }}>
          Créer un compte
        </Link>

        <p className="note centre" style={{ marginTop: 'var(--ss-espace-m)' }}>
          {t('auth.pasDeCompte')}{' '}
          <Link href="/inscription">{t('auth.inscription.titre')}</Link>
        </p>
      </div>
    </div>
  );
}
