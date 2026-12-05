import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import { EnTete } from '../../composants/EnTete';
import { Icone } from '../../composants/Icone';
import { CalculateurFret } from './calculateur';

export default function Fret() {
  return (
    <>
      <EnTete t={traducteur('fr')} />
      <main className="conteneur fret">
        <Link href="/">Retour à l’accueil</Link>
        <h1 className="ligne">
          <Icone nom="ship" libelle="" /> Fret et calcul du transport
        </h1>
        <p>Préparez votre envoi avant de demander un tarif. Ce calcul ne transmet aucune demande.</p>
        <CalculateurFret />
      </main>
    </>
  );
}
