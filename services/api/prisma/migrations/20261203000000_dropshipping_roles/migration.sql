ALTER TABLE "Utilisateur" ADD COLUMN "adminPrincipal" BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX "Utilisateur_adminPrincipal_unique" ON "Utilisateur" ("adminPrincipal") WHERE "adminPrincipal";

ALTER TABLE "Utilisateur" ADD CONSTRAINT "Utilisateur_adminPrincipal_actif"
    CHECK (NOT "adminPrincipal" OR ("etat" = 'actif' AND 'admin' = ANY("roles")));

ALTER TYPE "TypeTransaction" ADD VALUE 'retrait';

CREATE TABLE "DestinataireCommande" (
    "commandeId" TEXT PRIMARY KEY REFERENCES "Commande"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "adresse" TEXT NOT NULL
);
