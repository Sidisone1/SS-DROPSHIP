import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configurer } from '../src/application.js';
import { SessionsService } from '../src/auth/sessions.service.js';
import { lireConfiguration } from '../src/config.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { demarrerBase } from './base-de-test.js';

let base: Awaited<ReturnType<typeof demarrerBase>>;
let app: INestApplication;
let http: ReturnType<typeof request>;
let prisma: PrismaService;
let sessions: SessionsService;

beforeAll(async () => {
  base = await demarrerBase();
  const module = await Test.createTestingModule({
    imports: [AppModule.avec(lireConfiguration({ NODE_ENV: 'test', DATABASE_URL: base.url, DB_POOL_MAX: '1' }))],
  }).compile();
  app = configurer(module.createNestApplication({ logger: false }));
  await app.init();
  http = request(app.getHttpServer());
  prisma = app.get(PrismaService);
  sessions = app.get(SessionsService);
}, 60_000);

afterAll(async () => {
  await app?.close();
  await base?.arreter();
});

async function compte(role: 'client' | 'logistique' | 'support' | 'admin', mfaActive = true) {
  const utilisateur = await prisma.utilisateur.create({
    data: {
      nom: 'Compte fictif',
      email: `fret-${randomUUID()}@example.test`,
      paysCode: 'ML',
      motDePasseHash: 'inutilise',
      etat: 'actif',
      roles: [role],
      mfaActive,
    },
  });
  const session = await sessions.ouvrir(utilisateur, mfaActive || role === 'client' ? 'complet' : 'configuration_mfa');
  return { token: session.jetonAcces, id: utilisateur.id };
}

it('demande authentifiée, file logistique et statut client avec isolation, dédoublonnage et audit', async () => {
  const [client, autre, logistique, support, admin, sansMfa] = await Promise.all([
    compte('client'),
    compte('client'),
    compte('logistique'),
    compte('support'),
    compte('admin'),
    compte('logistique', false),
  ]);
  const f = {
    cle: randomUUID(),
    origine: 'Chine',
    destination: 'Mali',
    mode: 'bateau',
    transporteur: 'DHL',
    emballage: 'Carton',
    quantite: 2,
    kg: 12.5,
    longueurCm: 50,
    largeurCm: 40,
    hauteurCm: 30,
  };
  const clientRoute = '/v1/moi/demandes-fret';
  const file = '/v1/admin/demandes-fret';
  await http.post(clientRoute).send(f).expect(401);
  await http.get(file).auth(client.token, { type: 'bearer' }).expect(403);
  await http.get(file).auth(support.token, { type: 'bearer' }).expect(403);
  const mfa = await http.get(file).auth(sansMfa.token, { type: 'bearer' }).expect(403);
  expect(mfa.body.code).toBe('mfa_a_configurer');
  await http
    .post(clientRoute)
    .auth(client.token, { type: 'bearer' })
    .send({ ...f, quantite: 0 })
    .expect(422);
  const creation = await http
    .post(clientRoute)
    .auth(client.token, { type: 'bearer' })
    .send({ ...f, poidsTotalKg: 1, volumeTotalM3: 1 })
    .expect(201);
  const reference = creation.body.reference;
  expect(creation.body).toMatchObject({ poidsTotalKg: 25, volumeTotalM3: 0.12, etat: 'en_attente', priseLe: null });
  expect(creation.body).not.toHaveProperty('clientId');
  const doublon = await http.post(clientRoute).auth(client.token, { type: 'bearer' }).send(f).expect(201);
  expect(doublon.body.reference).toBe(reference);
  await http
    .post(clientRoute)
    .auth(client.token, { type: 'bearer' })
    .send({ ...f, kg: 9 })
    .expect(409);
  const isole = await http.get(clientRoute).auth(autre.token, { type: 'bearer' }).expect(200);
  expect(isole.body).toEqual([]);
  const fileAdmin = await http.get(file).auth(admin.token, { type: 'bearer' }).expect(200);
  expect(fileAdmin.body).toEqual([expect.objectContaining({ reference, longueurCm: 50 })]);
  const prise = `${file}/${reference}/prise-en-charge`;
  await http.post(prise).auth(support.token, { type: 'bearer' }).expect(403);
  const prises = await Promise.all([
    http.post(prise).auth(logistique.token, { type: 'bearer' }).expect(201),
    http.post(prise).auth(admin.token, { type: 'bearer' }).expect(201),
  ]);
  expect(prises.map((r) => r.body.priseLe)).toEqual([expect.any(String), prises[0]?.body.priseLe]);
  const chezClient = await http.get(clientRoute).auth(client.token, { type: 'bearer' }).expect(200);
  expect(chezClient.body).toEqual([expect.objectContaining({ reference, etat: 'en_etude' })]);
  expect(await prisma.journalAudit.count({ where: { action: 'fret.prise_en_charge', objetId: reference } })).toBe(1);
  expect(await prisma.ecritureLedger.count()).toBe(0);
  expect(await prisma.expedition.count()).toBe(0);
}, 30_000);
