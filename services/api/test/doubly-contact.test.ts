import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configurer } from '../src/application.js';
import { LimitesService } from '../src/auth/limites.service.js';
import { lireConfiguration } from '../src/config.js';
import { FOURNISSEUR_NOTIFICATIONS } from '../src/notifications/notifications.service.js';
import type { SandboxJournal } from '../src/notifications/sandbox-journal.js';
import { demarrerBase } from './base-de-test.js';

let app: INestApplication;
let http: ReturnType<typeof request>;
let base: Awaited<ReturnType<typeof demarrerBase>>;
let sandbox: SandboxJournal;
let limites: LimitesService;

const MDP = 'Bamako-2027!';

beforeAll(async () => {
  base = await demarrerBase();
  const config = lireConfiguration({
    NODE_ENV: 'test',
    DATABASE_URL: base.url,
    DB_POOL_MAX: '1',
    URL_WEB: 'https://ssdropship.com',
  });
  const module = await Test.createTestingModule({ imports: [AppModule.avec(config)] }).compile();
  app = configurer(module.createNestApplication({ logger: false }));
  await app.init();
  http = request(app.getHttpServer());
  sandbox = app.get(FOURNISSEUR_NOTIFICATIONS);
  limites = app.get(LimitesService);
}, 60_000);

afterAll(async () => {
  await app?.close();
  await base?.arreter();
});

beforeEach(() => {
  limites.vider();
});

describe('inscription multi-contact', () => {
  it('accepte téléphone ET email, envoie code par SMS si canalVerification=telephone', async () => {
    const r = await http
      .post('/v1/auth/inscription')
      .send({
        nom: 'Doubly SMS',
        telephone: '70 11 22 33',
        email: 'sms@exemple.ml',
        pays: 'ML',
        motDePasse: MDP,
        motDePasseConfirmation: MDP,
        cguAcceptees: true,
        canalVerification: 'telephone',
      })
      .expect(201);
    expect(r.body.canalVerification).toBe('sms');
    expect(sandbox.dernierCode(r.body.utilisateurId)).toBeTruthy();
  });

  it('accepte téléphone ET email, envoie code par email si canalVerification=email', async () => {
    const r = await http
      .post('/v1/auth/inscription')
      .send({
        nom: 'Doubly Email',
        telephone: '70 44 55 66',
        email: 'mail@exemple.ml',
        pays: 'ML',
        motDePasse: MDP,
        motDePasseConfirmation: MDP,
        cguAcceptees: true,
        canalVerification: 'email',
      })
      .expect(201);
    expect(r.body.canalVerification).toBe('email');
  });

  it('refuse si aucun contact fourni', async () => {
    await http
      .post('/v1/auth/inscription')
      .send({ nom: 'Sans Contact', pays: 'ML', motDePasse: MDP, motDePasseConfirmation: MDP, cguAcceptees: true })
      .expect(422);
  });

  it('utilise SMS par défaut si les deux contacts sont fournis sans préférence', async () => {
    const r = await http
      .post('/v1/auth/inscription')
      .send({
        nom: 'Defaut Canal',
        telephone: '70 77 88 99',
        email: 'defaut@exemple.ml',
        pays: 'ML',
        motDePasse: MDP,
        motDePasseConfirmation: MDP,
        cguAcceptees: true,
      })
      .expect(201);
    expect(r.body.canalVerification).toBe('sms');
  });
});
