# SS DROPSHIP — recette par écran

[Aperçu privé](https://ss-dropship-suivi-20-50.sidisone1.chatgpt.site/apercu-appareils.html?format=mobile&presentation=app#01) · [Registre interactif](https://ss-dropship-suivi-20-50.sidisone1.chatgpt.site/recette-ecrans.html).

Le Site privé est un prototype distinct du site Next.js et de l'API NestJS. Un bouton de l'aperçu ne prouve pas que l'API réelle est raccordée.

## Lot développé dans cette branche

- Le back-office Admin/Marketing lit et enregistre titre, texte, libellé, destination interne, visuel du catalogue et activation via l'API. Le principal peut attribuer le rôle Marketing via la gestion existante des rôles, avant reconnexion/MFA.
- La lecture publique ne renvoie que la bannière active. Chaque changement est versionné et journalisé dans la même transaction. Le client n'a aucune permission d'écriture.
- L'accueil Next.js lit l'API et rend toute la bannière cliquable. Le Site privé conserve l'éditeur local de démonstration : pas de raccordement automatique à cette branche. Téléversement réel, stockage des visuels, diffusion multi-dispositifs depuis Sites et validation en environnement partagé à venir.

## Ordre de validation restante

1. Inscription, connexion, récupération, préférences et rôles : comparer les API existantes aux formulaires du Site, vérifier chaque message d'erreur et état de session.
2. Recherche par mot et lien, recherche visuelle, fiches et favoris : intégrer le code Catalogue des PR dédiées ; importer un fournisseur à la fois avec accord, sans inventer les prix.
3. Demande d'achat, photo, devis, panier : vérifier créations, états, quantités et isolation des dossiers ; les pièces jointes nécessitent un stockage privé.
4. Entrepôt, réception, suivi, expédition et demandes au transporteur : pas de prix calculé artificiellement ; aucun vrai transporteur tant que son compte et les flux ne sont pas raccordés.
5. Wallet et paiements : tester en recette avec les prestataires autorisés et créditer seulement après confirmation authentifiée, jamais pendant l'audit de maquette.
6. Support, litiges et notifications : démonstrations locales seulement aujourd'hui sur Sites ; vérifier les destinataires et l'accès par rôle avant tout envoi réel.

Pour chaque écran : ouvrir sur les trois formats, tester les boutons et icônes, soumettre un formulaire valide puis invalide, recharger et vérifier les données, vérifier un rôle non autorisé. Consigner erreur et format avant de cocher.
