'use client';

import { calculerMesuresFret } from '@ss-dropship/types';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { Formulaire } from '../../composants/Formulaire';
import { Icone } from '../../composants/Icone';
import { soumettreFret } from './actions';

const champs = [
  ['quantite', 'Nombre de colis', '1', '1', '10000'],
  ['kg', 'Poids par colis (kg)', '0.01', 'any', undefined],
  ['longueurCm', 'Longueur par colis (cm)', '0.01', 'any', undefined],
  ['largeurCm', 'Largeur par colis (cm)', '0.01', 'any', undefined],
  ['hauteurCm', 'Hauteur par colis (cm)', '0.01', 'any', undefined],
] as const;

const format = new Intl.NumberFormat('fr-FR', { maximumSignificantDigits: 8 });
type Mesures = NonNullable<ReturnType<typeof calculerMesuresFret>>;
type Calcul = {
  mode: 'avion' | 'bateau';
  trajet: string;
  transporteur: string;
  emballage: string;
  quantite: number;
  mesures: Mesures;
  champs: Record<string, string | number>;
};

export function CalculateurFret({ connecte }: { connecte: boolean }) {
  const [calcul, setCalcul] = useState<Calcul | null>(null);
  const [erreur, setErreur] = useState('');
  function reinitialiser() {
    setCalcul(null);
    setErreur('');
  }
  function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    reinitialiser();
    const donnees = new FormData(e.currentTarget);
    const lire = (cle: string) => String(donnees.get(cle) ?? '').trim();
    const origine = lire('origine');
    const destination = lire('destination');
    const mode = lire('mode');
    if (!origine || !destination || (mode !== 'avion' && mode !== 'bateau')) {
      setErreur('Indiquez les deux pays et choisissez un mode de transport.');
      return;
    }
    const quantite = Number(lire('quantite'));
    const dimensions = {
      quantite,
      kg: Number(lire('kg')),
      longueurCm: Number(lire('longueurCm')),
      largeurCm: Number(lire('largeurCm')),
      hauteurCm: Number(lire('hauteurCm')),
    };
    const mesures = calculerMesuresFret(dimensions);
    if (!mesures) {
      setErreur('Vérifiez les quantités, le poids et les dimensions. Ces mesures dépassent les limites du calcul.');
      return;
    }
    setCalcul({
      mesures,
      mode,
      trajet: `${origine} → ${destination}`,
      transporteur: lire('transporteur') || 'Sans préférence',
      emballage: lire('emballage'),
      quantite,
      champs: {
        ...dimensions,
        cle: crypto.randomUUID(),
        origine,
        destination,
        mode,
        transporteur: lire('transporteur'),
        emballage: lire('emballage'),
      },
    });
  }

  return (
    <div className="fret-disposition">
      <form className="carte" onSubmit={soumettre} onChange={reinitialiser}>
        <fieldset>
          <legend>Trajet et transport</legend>
          <div className="fret-champs">
            <label>
              Pays de départ
              <input name="origine" maxLength={80} required />
            </label>
            <label>
              Pays de destination
              <input name="destination" maxLength={80} required />
            </label>
            <label>
              Transporteur
              <select name="transporteur" defaultValue="">
                <option value="">Sans préférence</option>
                <option>Partenaire SS DROPSHIP</option>
                <option>DHL</option>
                <option>Autre transporteur</option>
              </select>
            </label>
            <label>
              Mode de transport
              <select name="mode">
                <option value="avion">Avion</option>
                <option value="bateau">Bateau</option>
              </select>
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Emballage, poids et dimensions</legend>
          <div className="fret-champs">
            <label>
              Emballage
              <select name="emballage">
                <option>Carton</option>
                <option>Palette</option>
                <option>Caisse</option>
                <option>Autre</option>
              </select>
            </label>
            {champs.map(([nom, titre, min, step, max]) => (
              <label key={nom}>
                {titre}
                <input
                  type="number"
                  name={nom}
                  min={min}
                  step={step}
                  max={max}
                  defaultValue={nom === 'quantite' ? 1 : undefined}
                  required
                />
              </label>
            ))}
          </div>
          <p className="note">Utilisez ce calcul pour des colis identiques. Indiquez leurs dimensions extérieures.</p>
        </fieldset>
        <button type="submit" className="bouton">
          Calculer le poids et le volume
        </button>
      </form>
      <section className="carte" aria-labelledby="fret-resultat">
        <h2 id="fret-resultat" className="ligne">
          <Icone nom="scale" libelle="" taille={32} /> Résultat
        </h2>
        {erreur && <p role="alert">{erreur}</p>}
        <div aria-live="polite" aria-atomic="true">
          {calcul ? (
            <>
              <p>{calcul.trajet}</p>
              <p>
                {calcul.transporteur} · {calcul.quantite} × {calcul.emballage}
              </p>
              <dl className="fret-totaux">
                <div>
                  <dt>Poids total réel</dt>
                  <dd>{format.format(calcul.mesures.poidsTotalKg)} kg</dd>
                </div>
                <div>
                  <dt>Volume total</dt>
                  <dd>{format.format(calcul.mesures.volumeTotalM3)} m³</dd>
                </div>
              </dl>
              <p>
                {calcul.mode === 'avion'
                  ? 'En avion, le transporteur détermine le poids facturable.'
                  : 'En bateau, le volume en m³ (CBM) sert de base au devis selon le transporteur.'}
              </p>
            </>
          ) : (
            <p>Le poids et le volume s’afficheront ici après calcul.</p>
          )}
        </div>
        <p className="note">Aucun tarif n’est affiché tant qu’un transporteur n’a pas répondu.</p>
        {calcul &&
          (connecte ? (
            <Formulaire key={calcul.champs.cle} action={soumettreFret} bouton="Envoyer la demande à SS DROPSHIP">
              {Object.entries(calcul.champs).map(([nom, valeur]) => (
                <input key={nom} type="hidden" name={nom} value={valeur} />
              ))}
            </Formulaire>
          ) : (
            <Link href="/connexion">Se connecter pour envoyer une demande</Link>
          ))}
      </section>
    </div>
  );
}
