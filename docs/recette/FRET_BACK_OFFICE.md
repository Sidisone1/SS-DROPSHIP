# Recette : file de demandes de fret

Références : écran 56 du prototype et [préparation du fret](FRET_PREPARATION_V1.md).

1. En environnement de test, appliquer la migration `20261205000000_demandes_fret`. Utiliser un client et un compte logistique ou administrateur de test, avec double authentification configurée pour le personnel.
2. Côté client : **Accueil → Fret**, calculer deux cartons de 12,5 kg et 50 × 40 × 30 cm, puis **Envoyer la demande à SS DROPSHIP**. Une référence apparaît dans **Mes demandes de fret**. Un nouvel envoi avec la même clé ne duplique pas la demande.
3. Côté back-office : **Tableau de bord → Demandes de fret**. Vérifier la référence, le trajet, le mode, les dimensions, 25 kg et 0,12 m³. Cliquer sur **Prendre en charge**. Une seule entrée d’audit doit identifier l’agent et la date.
4. Recharger le client : la demande passe à **En étude par l’équipe SS DROPSHIP**. Un autre client ne voit pas cette demande. Un agent Support et un agent sans double authentification ne peuvent pas ouvrir la file.

La préférence de transporteur n’est pas une affectation. Aucun compte transporteur n’est raccordé à ce lot. Ne pas afficher de prix sans réponse du transporteur et ne pas créer d’expédition, de mouvement Wallet ou d’envoi automatique à ce stade. Le calcul seul reste utilisable sans compte et ne crée aucun dossier. Prochaine étape : affectation à un transporteur habilité et retour du devis dans l’espace client.
