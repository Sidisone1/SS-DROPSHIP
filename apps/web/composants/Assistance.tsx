import { traducteur } from '@ss-dropship/i18n';
import { Icone } from './Icone';

const t = traducteur('fr');
const centre = '/support';

const liensPied = [
  ['assistance.centre', `${centre}#centre-aide`],
  ['assistance.chat', `${centre}#assistant`],
  ['assistance.faq', `${centre}#faq`],
  ['assistance.litiges', `${centre}#litiges-et-retours`],
] as const;

export function PiedDePage() {
  return (
    <footer className="pied-de-page">
      <nav aria-labelledby="assistance-pied-titre">
        <h2 id="assistance-pied-titre">{t('assistance.titre')}</h2>
        <ul>
          {liensPied.map(([libelle, href]) => (
            <li key={href}>
              <a href={href}>{t(libelle)}</a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}

const raccourcisCompte = [
  ['assistance.centre', centre, 'support'],
  ['assistance.faq', `${centre}#faq`, 'info'],
  ['compte.parrainage', '#parrainage', 'users'],
  ['assistance.colis', `${centre}#colis-non-identifie`, 'search'],
] as const;

export function AssistanceCompte() {
  return (
    <section className="assistance-compte" aria-labelledby="assistance-compte-titre">
      <h2 id="assistance-compte-titre">{t('assistance.avantages')}</h2>
      <ul>
        {raccourcisCompte.map(([libelle, href, icone]) => (
          <li key={href}>
            <a href={href}>
              <Icone nom={icone} libelle="" taille={28} />
              <span>{t(libelle)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
