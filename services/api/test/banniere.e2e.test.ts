import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configurer } from '../src/application.js';
import { CLES, type Cles } from '../src/auth/cles.js';
import { lireConfiguration } from '../src/config.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { signerAcces } from '../src/securite/jetons.js';
import { demarrerBase } from './base-de-test.js';

let app: INestApplication;
let base: Awaited<ReturnType<typeof demarrerBase>>;
const chemin = '/v1/admin/contenu/banniere';
const contenu = {
  titre: 'Offre de rentrée',
  texte: 'Achats et colis',
  bouton: 'Découvrir',
  destination: 'services',
  visuel: 'box',
  active: true,
};

beforeAll(async () => {
  base = await demarrerBase();
  const module = await Test.createTestingModule({
    imports: [AppModule.avec(lireConfiguration({ NODE_ENV: 'test', DATABASE_URL: base.url, DB_POOL_MAX: '1' }))],
  }).compile();
  app = configurer(module.createNestApplication({ logger: false }));
  await app.init();
}, 60_000);
afterAll(async () => {
  await app?.close();
  await base?.arreter();
});
async function session(role: 'admin' | 'client' | 'marketing', portee: 'complet' | 'configuration_mfa' = 'complet') {
  const prisma = app.get(PrismaService);
  const utilisateur = await prisma.utilisateur.create({
    data: {
      email: `${role}-${portee}@example.test`,
      nom: 'Test recette',
      motDePasseHash: 'fixture',
      paysCode: 'ML',
      mfaActive: role !== 'client' && portee === 'complet',
      roles: [role],
      etat: 'actif',
    },
  });
  const s = await prisma.session.create({
    data: { utilisateurId: utilisateur.id, jetonHash: utilisateur.id, expireLe: new Date(Date.now() + 100_000) },
  });
  const token = await signerAcces(
    { sub: utilisateur.id, sid: s.id, roles: [role], portee },
    app.get<Cles>(CLES).jetons,
  );
  return { Authorization: `Bearer ${token}` };
}

it('applique le contrôle des rôles et stocke chaque version avec journal dans la même transaction', async () => {
  const http = request(app.getHttpServer());
  const publicUrl = '/v1/contenu/banniere';
  await http.get(publicUrl).expect(200, { banniere: null });
  await http.put(chemin).send(contenu).expect(401);
  await http
    .put(chemin)
    .set(await session('client'))
    .send(contenu)
    .expect(403);
  await http
    .put(chemin)
    .set(await session('marketing', 'configuration_mfa'))
    .send(contenu)
    .expect(403);
  const marketing = await session('marketing');
  await http
    .put(chemin)
    .set(marketing)
    .send({ ...contenu, destination: 'https://example.com' })
    .expect(422);
  await http.put(chemin).set(marketing).send(contenu).expect(200, { banniere: contenu });
  await http.get(publicUrl).expect(200, { banniere: contenu });
  const masquee = { ...contenu, active: false };
  const admin = await session('admin');
  await http.put(chemin).set(admin).send(masquee).expect(200, { banniere: masquee });
  await http.get(chemin).set(admin).expect(200, { banniere: masquee });
  await http.get(publicUrl).expect(200, { banniere: null });
  const prisma = app.get(PrismaService);
  expect(await prisma.parametre.count({ where: { cle: 'contenu.banniere.accueil' } })).toBe(2);
  expect(await prisma.journalAudit.count({ where: { action: 'banniere.modification' } })).toBe(2);
});
