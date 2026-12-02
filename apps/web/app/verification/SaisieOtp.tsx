'use client';
import { useActionState, useEffect, useRef, useState } from 'react';

type Etat = { erreur?: string; message?: string };
type Action = (etat: Etat, donnees: FormData) => Promise<Etat>;

interface Props {
  action: Action;
  utilisateurId: string;
  canal: 'sms' | 'email';
}

export function SaisieOtp({ action, utilisateurId, canal }: Props) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const [chiffres, setChiffres] = useState(['', '', '', '', '', '']);
  const [secondes, setSecondes] = useState(60);
  const refs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];
  const refRenvoyer = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (secondes <= 0) return;
    const id = setTimeout(() => setSecondes((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondes]);

  const code = chiffres.join('');
  const complet = code.length === 6;

  const handleChange = (i: number, val: string) => {
    const c = val.replace(/\D/g, '').slice(-1);
    const next = [...chiffres];
    next[i] = c;
    setChiffres(next);
    if (c && i < 5) refs[i + 1]?.current?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !chiffres[i] && i > 0) refs[i - 1]?.current?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const texte = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!texte) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < texte.length; i++) next[i] = texte.charAt(i);
    setChiffres(next);
    refs[Math.min(texte.length, 5)]?.current?.focus();
  };

  const min = String(Math.floor(secondes / 60)).padStart(1, '0');
  const sec = String(secondes % 60).padStart(2, '0');

  return (
    <form action={envoyer} className="formulaire">
      <input type="hidden" name="utilisateurId" value={utilisateurId} />
      <input type="hidden" name="code" value={code} />

      {etat?.erreur ? (
        <p className="alerte" role="alert">
          {etat.erreur}
        </p>
      ) : null}
      {etat?.message ? (
        <p className="info" role="status">
          {etat.message}
        </p>
      ) : null}

      <div className="cercle-icone">
        <img
          src={canal === 'email' ? '/icones/mail.png' : '/icones/phone.png'}
          alt=""
          width={40}
          height={40}
        />
      </div>

      <p style={{ textAlign: 'center', marginBottom: 'var(--ss-espace-l)' }}>
        Entrez le code à 6 chiffres reçu par{' '}
        <strong>{canal === 'email' ? 'email' : 'SMS'}</strong>.
      </p>

      <div className="otp-grille" role="group" aria-label="Code de vérification">
        {chiffres.map((c, i) => (
          <input
            key={i}
            ref={refs[i]}
            className={`otp-case${c ? ' rempli' : ''}`}
            type="tel"
            inputMode="numeric"
            maxLength={1}
            value={c}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            aria-label={`Chiffre ${i + 1}`}
          />
        ))}
      </div>

      <button
        type="submit"
        className="bouton bouton-principal"
        disabled={!complet || enCours}
        style={{ marginTop: 'var(--ss-espace-l)', width: '100%' }}
      >
        {enCours ? 'Vérification…' : 'Confirmer le code'}
      </button>

      <p className="compte-rebours" style={{ marginTop: 'var(--ss-espace-m)' }}>
        {secondes > 0 ? (
          <>Renvoyer dans {min}:{sec}</>
        ) : (
          <button
            ref={refRenvoyer}
            type="submit"
            name="action"
            value="renvoyer"
            className="lien-bouton"
            onClick={() => setSecondes(60)}
          >
            Renvoyer le code
          </button>
        )}
      </p>
    </form>
  );
}
