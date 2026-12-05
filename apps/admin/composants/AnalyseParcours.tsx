import { type Filtres, mesurer, parcours, pourcentage, signauxFictifs } from '../lib/parcours';

const nombres = new Intl.NumberFormat('fr-FR');
const taux = (n: number | null) => (n === null ? '—' : `${n} %`);

export function AnalyseParcours({ choix, simulation }: { choix: Filtres; simulation: boolean }) {
  const metriques = simulation ? mesurer(signauxFictifs(), choix) : null;
  const configuration = parcours[choix.parcours];
  const pic = Math.max(1, ...(metriques?.jours.map((j) => j.web + j.app) ?? []));
  const maximum = metriques?.etapes[0] ?? 0;
  const etapes = configuration.etapes;
  const abandons = metriques?.etapes.slice(1).map((n, i) => (metriques.etapes[i] ?? 0) - n) ?? [];
  const frein = abandons.indexOf(Math.max(...abandons, 0));
  const arrivee = etapes[frein + 1];
  return (
    <>
      <div className="console-intro">
        <div>
          <p className="console-sur-titre">Pilotage produit</p>
          <h1>Analyse des parcours</h1>
          <p>Comprendre où les utilisateurs avancent et où ils s’arrêtent.</p>
        </div>
        <span className="console-badge">{simulation ? 'Données fictives' : 'Collecte désactivée'}</span>
      </div>
      {simulation ? (
        <>
          <form className="analyse-filtres" action="/tableau-de-bord/analyse" method="GET">
            <label>
              Parcours
              <select aria-label="Parcours" name="parcours" defaultValue={choix.parcours}>
                <option value="lien">Commande par lien</option>
                <option value="boutique">Boutique</option>
                <option value="fret">Demande de fret</option>
              </select>
            </label>
            <label>
              Canal
              <select aria-label="Canal" name="canal" defaultValue={choix.canal}>
                <option value="tous">Tous les canaux</option>
                <option value="web">Site web</option>
                <option value="app">Application</option>
              </select>
            </label>
            <label>
              Période de test
              <select aria-label="Période de test" name="jours" defaultValue={String(choix.jours)}>
                <option value="7">7 jours</option>
                <option value="30">30 jours</option>
              </select>
            </label>
            <button className="bouton" type="submit">
              Appliquer
            </button>
          </form>
          {metriques && (
            <>
              <div className="analyse-kpi">
                <article>
                  <p>Parcours commencés</p>
                  <strong>{nombres.format(maximum)}</strong>
                  <small>Sessions ayant démarré ce parcours</small>
                </article>
                <article>
                  <p>Demandes ou commandes envoyées</p>
                  <strong>{nombres.format(metriques.etapes[3] ?? 0)}</strong>
                  <small>Dernière étape atteinte · pas un paiement</small>
                </article>
                <article className="analyse-kpi-accent">
                  <p>Taux de complétion</p>
                  <strong>{taux(metriques.taux)}</strong>
                  <small>Envois ÷ parcours commencés</small>
                </article>
              </div>
              <div className="analyse-grille">
                <section className="analyse-panneau" aria-labelledby="etapes-titre">
                  <p className="console-sur-titre">Conversion</p>
                  <h2 id="etapes-titre">{configuration.titre}</h2>
                  <ol className="analyse-etapes">
                    {etapes.map((etape, i) => (
                      <li key={etape}>
                        <span className="etape-no">{i + 1}</span>
                        <div>
                          <div className="etape-libelle">
                            <span>{etape}</span>
                            <strong>{nombres.format(metriques.etapes[i] ?? 0)}</strong>
                          </div>
                          <progress aria-label={etape} value={metriques.etapes[i] ?? 0} max={Math.max(1, maximum)} />
                          {i > 0 && (
                            <small>
                              {taux(pourcentage(metriques.etapes[i] ?? 0, metriques.etapes[i - 1] ?? 0))} depuis l’étape
                              précédente
                            </small>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
                <section className="analyse-panneau" aria-labelledby="activite-titre">
                  <p className="console-sur-titre">Tendance</p>
                  <h2 id="activite-titre">Activité par jour</h2>
                  <p className="note analyse-legende">
                    <span>Site web</span>
                    <span>Application</span>
                  </p>
                  <div className="analyse-histogramme" aria-hidden="true">
                    {metriques.jours.map((j) => (
                      <div key={j.jour} title={`J${j.jour}: ${j.web} web, ${j.app} app`}>
                        <span className="barre-app" style={{ height: `${(j.app / pic) * 100}%` }} />
                        <span className="barre-web" style={{ height: `${(j.web / pic) * 100}%` }} />
                      </div>
                    ))}
                  </div>
                  <div className="analyse-axe" aria-hidden="true">
                    <span>J−{choix.jours - 1}</span>
                    <span>Jour 0</span>
                  </div>
                  <details>
                    <summary>Lire les chiffres par jour</summary>
                    <table className="analyse-donnees">
                      <thead>
                        <tr>
                          <th scope="col">Jour</th>
                          <th scope="col">Web</th>
                          <th scope="col">App</th>
                        </tr>
                      </thead>
                      <tbody>
                        {metriques.jours.map((j) => (
                          <tr key={j.jour}>
                            <th scope="row">{j.jour === 0 ? 'Jour 0' : `J${j.jour}`}</th>
                            <td>{j.web}</td>
                            <td>{j.app}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </section>
              </div>
              <section className="analyse-panneau analyse-frein">
                <p className="console-sur-titre">À examiner</p>
                <h2>Points de friction</h2>
                {frein >= 0 && arrivee && (abandons[frein] ?? 0) > 0 && (
                  <p>
                    <strong>{nombres.format(abandons[frein] ?? 0)} sorties</strong> avant « {arrivee} », la plus forte
                    baisse de ce parcours dans la sélection.
                  </p>
                )}
                <p>
                  {configuration.probleme} : <strong>{nombres.format(metriques.blocages)} sessions</strong>. Une baisse
                  ne prouve pas sa cause.
                </p>
              </section>
            </>
          )}
          <p className="note">
            Simulation locale. Aucun enregistrement de session, aucun profil individuel ni donnée envoyée à un
            fournisseur.
          </p>
        </>
      ) : (
        <section className="analyse-panneau">
          <h2>Pas de données d’analyse</h2>
          <p>Aucun outil de collecte n’est actif. Le suivi des visiteurs n’a pas été activé.</p>
        </section>
      )}
    </>
  );
}
