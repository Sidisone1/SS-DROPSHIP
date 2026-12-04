import { traducteur } from '@ss-dropship/i18n';
import { EnTete } from '../../composants/EnTete';

const t = traducteur('fr');
const sujets = [
  ['faq', 'assistance.faq'],
  ['colis-non-identifie', 'assistance.colis'],
  ['litiges-et-retours', 'assistance.litiges'],
] as const;

const questions = ['modes', 'entrepot', 'parrainage'] as const;

export default function CentreAide() {
  return (
    <>
      <EnTete t={t} />
      <main className="conteneur aide">
        <h1 id="centre-aide">{t('assistance.centre')}</h1>

        <section className="carte" id="assistant" aria-labelledby="titre-assistant">
          <h2 id="titre-assistant">{t('assistance.chat')}</h2>
          <p>{t('assistance.chat.intro')}</p>
          <ul className="aide-sujets">
            {sujets.map(([ancre, libelle]) => (
              <li key={ancre}>
                <a href={`#${ancre}`}>{t(libelle)}</a>
              </li>
            ))}
          </ul>
        </section>

        <section className="carte" id="faq" aria-labelledby="titre-faq">
          <h2 id="titre-faq">{t('assistance.faq')}</h2>
          {questions.map((question) => (
            <details key={question}>
              <summary>{t(`assistance.faq.${question}.question`)}</summary>
              <p>{t(`assistance.faq.${question}.reponse`)}</p>
              {question === 'parrainage' && <a href="/compte#parrainage">{t('compte.parrainage')}</a>}
            </details>
          ))}
        </section>

        <section className="carte" id="colis-non-identifie" aria-labelledby="titre-colis">
          <h2 id="titre-colis">{t('assistance.colis')}</h2>
          <p>{t('assistance.colis.consignes')}</p>
          <p>{t('assistance.colis.disponibilite')}</p>
        </section>

        <section className="carte" id="litiges-et-retours" aria-labelledby="titre-litiges">
          <h2 id="titre-litiges">{t('assistance.litiges')}</h2>
          <p>{t('assistance.litiges.consignes')}</p>
          <p>{t('assistance.litiges.disponibilite')}</p>
        </section>
      </main>
    </>
  );
}
