'use client';
import { PAYS, PAYS_PAR_DEFAUT } from '@ss-dropship/config';
import { useActionState, useState } from 'react';

type Etat = { erreur?: string; message?: string };
type Action = (etat: Etat, donnees: FormData) => Promise<Etat>;

function forceMotDePasse(mdp: string): 0 | 1 | 2 | 3 {
  if (!mdp) return 0;
  let score = 0;
  if (mdp.length >= 8) score++;
  if (/[A-Z]/.test(mdp) && /[a-z]/.test(mdp)) score++;
  if (/[0-9]/.test(mdp) && /[^A-Za-z0-9]/.test(mdp)) score++;
  return score as 0 | 1 | 2 | 3;
}

export function FormulaireInscription({ action, parrain = '' }: { action: Action; parrain?: string }) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const [motDePasse, setMotDePasse] = useState('');
  const [canal, setCanal] = useState<'telephone' | 'email'>('telephone');

  const force = forceMotDePasse(motDePasse);
  const libelle = force === 1 ? 'Faible' : force === 2 ? 'Moyen' : force === 3 ? 'Fort' : '';
  const classeLibelle = force === 1 ? 'faible' : force === 3 ? 'fort' : '';

  const paysOuverts = PAYS.filter((p) => p.ouvert);

  return (
    <form action={envoyer} className="formulaire" noValidate>
      {/* Hidden canal input — synced with visual buttons */}
      <input type="hidden" name="canalVerification" value={canal} />

      {etat?.erreur ? (
        <p className="alerte" role="alert">
          {etat.erreur}
        </p>
      ) : null}

      {/* Nom */}
      <label>
        Nom complet
        <input name="nom" autoComplete="name" required placeholder="Ex. Fatou Traoré" />
      </label>

      {/* Pays (MVP : Mali uniquement — sélecteur caché) */}
      <select name="pays" defaultValue={PAYS_PAR_DEFAUT} aria-hidden="true" style={{ display: 'none' }}>
        {paysOuverts.map((p) => (
          <option key={p.code} value={p.code}>
            {p.nom}
          </option>
        ))}
      </select>

      {/* Téléphone */}
      <label>Numéro de téléphone</label>
      <div className="groupe-telephone">
        <select className="indicatif" name="indicatif" defaultValue="+223">
          {paysOuverts.map((p) => (
            <option key={p.code} value={p.indicatif}>
              {p.indicatif}
            </option>
          ))}
        </select>
        <input
          name="telephone"
          type="tel"
          autoComplete="tel"
          placeholder="XX XX XX XX"
        />
      </div>

      {/* Email */}
      <label>
        Adresse email
        <input name="email" type="email" autoComplete="email" placeholder="votre@email.com" />
      </label>

      {/* Canal de vérification */}
      <div>
        <span style={{ display: 'block', marginBottom: 'var(--ss-espace-s)', fontSize: '14px', fontWeight: 600 }}>
          Recevoir le code de vérification par
        </span>
        <div className="canal-choix" role="group" aria-label="Canal de vérification">
          <button
            type="button"
            className={`canal-btn${canal === 'telephone' ? ' actif' : ''}`}
            data-canal="telephone"
            onClick={() => setCanal('telephone')}
          >
            SMS
          </button>
          <button
            type="button"
            className={`canal-btn${canal === 'email' ? ' actif' : ''}`}
            data-canal="email"
            onClick={() => setCanal('email')}
          >
            Email
          </button>
        </div>
      </div>

      {/* Mot de passe + indicateur de force */}
      <div className="force-mdp">
        <label>
          Mot de passe
          <input
            name="motDePasse"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
          />
        </label>
        {motDePasse && (
          <>
            <div className="force-barres" aria-hidden="true">
              <div className={`force-barre${force >= 1 ? ` ${classeLibelle || 'moyen'}` : ''}`} />
              <div className={`force-barre${force >= 2 ? ` ${classeLibelle || 'moyen'}` : ''}`} />
              <div className={`force-barre${force >= 3 ? ' fort' : ''}`} />
            </div>
            <span className={`force-libelle ${classeLibelle}`}>{libelle}</span>
          </>
        )}
      </div>

      {/* Confirmation */}
      <label>
        Confirmer le mot de passe
        <input name="motDePasseConfirmation" type="password" autoComplete="new-password" required />
      </label>

      {/* Parrainage */}
      <div className="section-parrainage">
        <div className="section-parrainage-titre">
          <img src="/icones/gift.png" alt="" width={20} height={20} />
          Code de parrainage (facultatif)
        </div>
        <input
          name="codeParrainage"
          autoCapitalize="characters"
          defaultValue={parrain}
          placeholder="Ex. AWA001"
        />
      </div>

      {/* CGU */}
      <label className="case">
        <input name="cguAcceptees" type="checkbox" required />
        J&apos;accepte les{' '}
        <a href="/conditions" target="_blank" rel="noopener noreferrer">
          conditions d&apos;utilisation
        </a>
      </label>

      <button type="submit" className="bouton bouton-principal" disabled={enCours} style={{ width: '100%' }}>
        {enCours ? 'Création en cours…' : 'Créer mon compte'}
      </button>
    </form>
  );
}
