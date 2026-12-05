CREATE TYPE "EtatDemandeFret" AS ENUM ('en_attente', 'en_etude');

CREATE TABLE "DemandeFret" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "reference" TEXT NOT NULL UNIQUE,
  "clientId" TEXT NOT NULL REFERENCES "Utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "cle" UUID NOT NULL,
  "empreinte" TEXT NOT NULL,
  "origine" VARCHAR(80) NOT NULL,
  "destination" VARCHAR(80) NOT NULL,
  "mode" VARCHAR(10) NOT NULL CHECK ("mode" IN ('avion', 'bateau')),
  "transporteur" VARCHAR(30) NOT NULL CHECK ("transporteur" IN ('', 'Partenaire SS DROPSHIP', 'DHL', 'Autre transporteur')),
  "emballage" VARCHAR(10) NOT NULL CHECK ("emballage" IN ('Carton', 'Palette', 'Caisse', 'Autre')),
  "quantite" INTEGER NOT NULL CHECK ("quantite" BETWEEN 1 AND 10000),
  "kg" DOUBLE PRECISION NOT NULL CHECK ("kg" BETWEEN 0.01 AND 100000000),
  "longueurCm" DOUBLE PRECISION NOT NULL CHECK ("longueurCm" >= 0.01 AND "longueurCm" < 'Infinity'::DOUBLE PRECISION),
  "largeurCm" DOUBLE PRECISION NOT NULL CHECK ("largeurCm" >= 0.01 AND "largeurCm" < 'Infinity'::DOUBLE PRECISION),
  "hauteurCm" DOUBLE PRECISION NOT NULL CHECK ("hauteurCm" >= 0.01 AND "hauteurCm" < 'Infinity'::DOUBLE PRECISION),
  "poidsTotalKg" DOUBLE PRECISION NOT NULL CHECK ("poidsTotalKg" BETWEEN 0.01 AND 100000000),
  "volumeTotalM3" DOUBLE PRECISION NOT NULL CHECK ("volumeTotalM3" > 0 AND "volumeTotalM3" <= 100000000),
  "etat" "EtatDemandeFret" NOT NULL DEFAULT 'en_attente',
  "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "priseLe" TIMESTAMP(3),
  CONSTRAINT "DemandeFret_etat_prise_coherents" CHECK (("etat" = 'en_attente') = ("priseLe" IS NULL))
);

CREATE UNIQUE INDEX "DemandeFret_clientId_cle_key" ON "DemandeFret"("clientId", "cle");
CREATE INDEX "DemandeFret_clientId_creeLe_idx" ON "DemandeFret"("clientId", "creeLe");
CREATE INDEX "DemandeFret_creeLe_idx" ON "DemandeFret"("creeLe");
