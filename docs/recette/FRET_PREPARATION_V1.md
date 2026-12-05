# Recette SS DROPSHIP : préparer un fret

- Référence : [écran 56 de l’artefact interactif](https://ss-dropship-suivi-20-50.sidisone1.chatgpt.site/apercu-appareils.html?format=mobile#56). Dans le site Next.js : **Accueil → Fret et calcul du transport** (route `/fret`).
- Le calcul prépare un envoi de colis identiques. Le poids total est le poids d’un colis multiplié par la quantité. Le volume total (CBM) correspond au produit des dimensions extérieures en cm, multiplié par la quantité et divisé par 1 000 000.
- Essai : Chine → Mali, 2 cartons de 12,5 kg et de 50 × 40 × 30 cm : **25 kg et 0,12 m³**. Passer d’Avion à Bateau, puis recalculer : mêmes mesures, indication adaptée au mode. Modifier un champ : aucun ancien résultat n’est conservé. Un champ obligatoire vide ou une mesure hors limites ne doit pas afficher de résultat.
- La liste de transporteurs sert à la préparation locale. Elle n'indique ni partenariat actif ni disponibilité. Le poids facturable, les tarifs et les devis ne sont pas calculés ici. Rien n’est transmis, aucun dossier de suivi n’est créé. Le prochain lot est la demande dans le compte d’un transporteur habilité et l’affichage de sa réponse au client.
- L’inventaire [Sites v86](../../design/mockups/INVENTAIRE_INTERACTIF_SITES_V86.md) trace les 61 écrans numérotés vérifiés ; ne pas assimiler ce prototype ou ce lot à l’implémentation des 80 écrans demandés.
