# SS DROPSHIP · Console admin et analyse des parcours

## 5 décembre 2026 · Référence et périmètre

La vidéo « Dashboard V14 » fournie le 05/12 sert de référence de composition :
en-tête léger, navigation compacte, cartes, graphique et informations secondaires. La console
garde ses propres couleurs SS DROPSHIP (bleu/blanc/bleu nuit, rouge d’accent, sans jaune).
Aucun code, logo ou graphisme de la vidéo n’est repris. La page d’accueil client,
l’application mobile client, le wallet, les routes d’administration et les permissions métier
ne changent pas.

## Ce qui est testable

- Ouvrir **Tableau de bord → Analyse des parcours** avec un compte Administration dont la double
  authentification est validée. Les autres rôles ne voient pas le module et l’URL ne donne pas accès aux données.
- Uniquement en développement local ou Vercel Preview, `SS_ANALYSE_DEMO=1` active les données fictives.
  Envoyer les filtres **Commande par lien / Boutique / Demande de fret**, **Site web / Application / Tous**,
  **7 / 30 jours**. Vérifier les étapes, les abandons, le taux de complétion et les chiffres par jour.
- La date « Jour 0 » désigne la fin du scénario fictif, pas la date courante.
  Les étapes sont ordonnées et dédupliquées par session et par canal, sans rapprochement interappareils.
  Un envoi n’est ni une vente encaissée ni un paiement. Une sortie ne prouve pas la cause.
- Hors simulation, la page indique que la collecte est désactivée et n’affiche aucune statistique.
  L’aperçu autonome reprend le rendu du module et ses filtres ; il ne fait ni connexion ni appel API.

## Comparatif vérifié en ligne le 5 décembre 2026

| Outil | Intérêt pour SS DROPSHIP | Décision |
|---|---|---|
| [PostHog : événements](https://posthog.com/docs/product-analytics/capture-events) et [contrôle du replay](https://posthog.com/docs/session-replay/how-to-control-which-sessions-you-record) | Étapes métier et outils web/mobile, analyse des abandons par canal | Candidat recommandé pour une recette séparée avec événements explicites, sans autocapture, replay ni profil. Non raccordé. |
| [Matomo : suivi et consentement](https://developer.matomo.org/guides/tracking-consent) et [sans cookies](https://matomo.org/faq/general/faq_157/) | Alternative si l’entreprise préfère contrôler son hébergement | Hébergement et exploitation à arbitrer ; pas installé. |
| [Plausible : entonnoirs](https://plausible.io/docs/funnel-analysis) | Mesure légère du site web avec objectifs explicites | Bonne option si le besoin se limite au site ; pas retenu pour le premier lot commun web/app. |

## Raccordement futur, à valider avant tout suivi réel

Au départ, émettre seulement des noms d’événements choisis (ex. `apercu_trouve`,
`demande_fret_envoyee`) et des valeurs de catégories autorisées : canal, parcours,
étape, résultat normalisé. Utiliser une session aléatoire de courte durée distincte de
l’identifiant du compte. Ne jamais envoyer l’URL produit, le terme de recherche saisi, les champs
de formulaire, les identifiants de commande, le contenu des chats, les données de paiement,
les coordonnées ni les journaux bruts. Les achats futurs se mesurent côté serveur sur un événement
métier confirmé, pas sur un clic. L’utilisateur peut refuser la mesure ou retirer son choix
sans perdre l’accès au service. Vérifier la règle applicable, la durée, le lieu de traitement,
les fournisseurs et la transparence avant tout suivi ; aucune exception au consentement n’est présumée.

Avant raccordement, préparer un environnement de test isolé, comptes et événements fictifs,
filtrage strict des champs, purge, accès Administration, et vérification réseau que le refus
ou le retrait supprime les envois. Aucun achat ni compte fournisseur créé par ce lot.
