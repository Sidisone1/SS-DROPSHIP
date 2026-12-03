// Parcours catalogue sur une vraie base (PGlite) : gestion admin (US-CAT-06) puis lecture client et favoris (US-CAT-01 à 05).
import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configurer } from '../src/application.js';
import { LimitesService } from '../src/auth/limites.service.js';
import { lireConfiguration } from '../src/config.js';
import { FOURNISSEUR_NOTIFICATIONS } from '../src/notifications/notifications.service.js';
import type { SandboxJournal } from '../src/notifications/sandbox-journal.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { hacherMotDePasse } from '../src/securite/motdepasse.js';
import { base32Decoder, codeTotp } from '../src/securite/totp.js';
import { demarrerBase } from './base-de-test.js';

let app: INestApplication;
let http: ReturnType<typeof request>;
let base: Awaited<ReturnType<typeof demarrerBase>>;
let prisma: PrismaService;
let admin: Record<string, string>;
let client: Record<string, string>;

const MDP = 'Bamako-2027!';

/** Admin avec double authentification activée, puis jeton de portée complète. */
async function jetonAdmin(): Promise<Record<string, string>> {
  const email = 'catalogue-admin@ssdropship.test';
  const mdp = 'Admin-tres-solide-2027';
  await prisma.utilisateur.create({
    data: {
      nom: 'Admin catalogue',
      email,
      motDePasseHash: await hacherMotDePasse(mdp),
      paysCode: 'ML',
      etat: 'actif',
      roles: ['admin'],
    },
  });
  const limite = (await http.post('/v1/auth/connexion').send({ identifiant: email, motDePasse: mdp }).expect(200)).body;
  const auth = { Authorization: `Bearer ${limite.jetonAcces}` };
  const { secret } = (await http.post('/v1/auth/mfa/activation').set(auth).expect(201)).body;
  await http
    .post('/v1/auth/mfa/confirmation')
    .set(auth)
    .send({ code: codeTotp(base32Decoder(secret), Date.now()) })
    .expect(204);
  // Nouveau code sur la fenêtre suivante pour ne pas réutiliser le même (anti-rejeu).
  const code = codeTotp(base32Decoder(secret), Date.now() + 30_000);
  const j = (
    await http.post('/v1/auth/connexion').send({ identifiant: email, motDePasse: mdp, codeMfa: code }).expect(200)
  ).body;
  expect(j.portee).toBe('complet');
  return { Authorization: `Bearer ${j.jetonAcces}` };
}

async function jetonClient(): Promise<Record<string, string>> {
  const r = await http
    .post('/v1/auth/inscription')
    .send({
      nom: 'Fatou Keita',
      telephone: '70 00 00 77',
      pays: 'ML',
      motDePasse: MDP,
      motDePasseConfirmation: MDP,
      cguAcceptees: true,
    })
    .expect(201);
  const code = app.get<SandboxJournal>(FOURNISSEUR_NOTIFICATIONS).dernierCode(r.body.utilisateurId);
  await http.post('/v1/auth/verification').send({ utilisateurId: r.body.utilisateurId, code }).expect(200);
  const j = (await http.post('/v1/auth/connexion').send({ identifiant: '70 00 00 77', motDePasse: MDP }).expect(200))
    .body;
  return { Authorization: `Bearer ${j.jetonAcces}` };
}

beforeAll(async () => {
  base = await demarrerBase();
  const config = lireConfiguration({ NODE_ENV: 'test', DATABASE_URL: base.url, DB_POOL_MAX: '1' });
  const module = await Test.createTestingModule({ imports: [AppModule.avec(config)] }).compile();
  app = configurer(module.createNestApplication({ logger: false }));
  await app.init();
  http = request(app.getHttpServer());
  prisma = app.get(PrismaService);
  app.get(LimitesService).vider();
  admin = await jetonAdmin();
  client = await jetonClient();
}, 60_000);

afterAll(async () => {
  await app?.close();
  await base?.arreter();
});

describe('catalogue : gestion admin puis lecture client', () => {
  let categorieId = '';
  let fournisseurId = '';
  let produitId = '';

  it('refuse le back-office catalogue à un client et sans session', async () => {
    await http.get('/v1/admin/catalogue/produits').expect(401);
    expect((await http.get('/v1/admin/catalogue/produits').set(client).expect(403)).body.code).toBe('role_insuffisant');
  });

  it('crée une catégorie, refuse un slug en double ou mal formé, et journalise', async () => {
    const c = (
      await http
        .post('/v1/admin/catalogue/categories')
        .set(admin)
        .send({ slug: 'reseau', cleLibelle: 'categories.reseau', ordre: 1 })
        .expect(201)
    ).body;
    categorieId = c.id;
    expect(
      (
        await http
          .post('/v1/admin/catalogue/categories')
          .set(admin)
          .send({ slug: 'reseau', cleLibelle: 'x' })
          .expect(409)
      ).body.code,
    ).toBe('slug_existant');
    await http
      .post('/v1/admin/catalogue/categories')
      .set(admin)
      .send({ slug: 'Réseau !', cleLibelle: 'x' })
      .expect(422);
    await http
      .patch(`/v1/admin/catalogue/categories/${categorieId}`)
      .set(admin)
      .send({ parentId: categorieId })
      .expect(422);
    expect(
      await prisma.journalAudit.count({ where: { action: 'catalogue.categorie.creation', objetId: categorieId } }),
    ).toBe(1);
  });

  it('crée un fournisseur toujours « à valider », même si un autre état est demandé', async () => {
    const f = (
      await http
        .post('/v1/admin/catalogue/fournisseurs')
        .set(admin)
        .send({
          nom: 'Shenzhen Net Co',
          paysOrigine: 'cn',
          categories: ['reseau'],
          delaiMoyenJours: 12,
          contactInterne: { whatsapp: '+86 000 0000' },
          etat: 'valide',
        })
        .expect(201)
    ).body;
    fournisseurId = f.id;
    expect(f).toMatchObject({ etat: 'a_valider', paysOrigine: 'CN' });
  });

  it('crée un produit « à valider » et exige la devise avec le prix', async () => {
    const champs = { titre: 'Routeur Wi-Fi 6', categorieId: '', fournisseurId: '', prixIndicatif: 45_000 };
    await http
      .post('/v1/admin/catalogue/produits')
      .set(admin)
      .send({ ...champs, categorieId, fournisseurId })
      .expect(422);
    await http
      .post('/v1/admin/catalogue/produits')
      .set(admin)
      .send({ ...champs, categorieId: 'inconnue', fournisseurId, devise: 'XOF' })
      .expect(404);
    const p = (
      await http
        .post('/v1/admin/catalogue/produits')
        .set(admin)
        .send({ ...champs, categorieId, fournisseurId, devise: 'XOF', variantes: ['Blanc'], misEnAvant: true })
        .expect(201)
    ).body;
    produitId = p.id;
    expect(p).toMatchObject({ etat: 'a_valider', prixIndicatif: 45_000, devise: 'XOF' });
    expect((await http.get(`/v1/admin/catalogue/produits/${produitId}`).set(admin).expect(200)).body.titre).toBe(
      'Routeur Wi-Fi 6',
    );
    await http.get('/v1/admin/catalogue/produits/inconnu').set(admin).expect(404);
    const f = (await http.get(`/v1/admin/catalogue/fournisseurs/${fournisseurId}`).set(admin).expect(200)).body;
    expect(f.contactInterne).toEqual({ whatsapp: '+86 000 0000' });
  });

  it('rien n’est visible côté client tant que rien n’est validé', async () => {
    expect((await http.get('/v1/categories').expect(200)).body).toEqual([]);
    expect((await http.get('/v1/produits').expect(200)).body.elements).toEqual([]);
    await http.get(`/v1/produits/${produitId}`).expect(404);
    expect((await http.get('/v1/fournisseurs').expect(200)).body).toEqual([]);
  });

  it('refuse de valider un produit dont le fournisseur n’est pas validé, puis valide dans l’ordre', async () => {
    expect(
      (
        await http
          .post(`/v1/admin/catalogue/produits/${produitId}/etat`)
          .set(admin)
          .send({ etat: 'valide' })
          .expect(409)
      ).body.code,
    ).toBe('fournisseur_non_valide');
    await http
      .post(`/v1/admin/catalogue/fournisseurs/${fournisseurId}/etat`)
      .set(admin)
      .send({ etat: 'valide' })
      .expect(201);
    expect(
      (
        await http
          .post(`/v1/admin/catalogue/fournisseurs/${fournisseurId}/etat`)
          .set(admin)
          .send({ etat: 'valide' })
          .expect(409)
      ).body.code,
    ).toBe('transition_interdite');
    await http.post(`/v1/admin/catalogue/produits/${produitId}/etat`).set(admin).send({ etat: 'valide' }).expect(201);
    const journal = await prisma.journalAudit.findFirstOrThrow({
      where: { action: 'catalogue.produit.etat', objetId: produitId },
    });
    expect(journal).toMatchObject({ avant: { etat: 'a_valider' }, apres: { etat: 'valide' } });
  });

  it('côté client : catégorie, recherche, filtres, fiche avec mention de prix, sans coordonnées internes', async () => {
    expect((await http.get('/v1/categories').expect(200)).body).toEqual([
      { id: categorieId, slug: 'reseau', libelle: 'categories.reseau' },
    ]);
    const r = (await http.get('/v1/produits?q=routeur&categorie=reseau&prixMax=50000').expect(200)).body;
    expect(r.elements).toHaveLength(1);
    expect((await http.get('/v1/produits?prixMin=50000').expect(200)).body.elements).toHaveLength(0);
    await http.get('/v1/produits?prixMin=9&prixMax=1').expect(422);
    const fiche = (await http.get(`/v1/produits/${produitId}`).expect(200)).body;
    expect(fiche).toMatchObject({
      prixIndicatif: { valeur: 45_000, devise: 'XOF' },
      mentionPrix: 'Prix indicatif, confirmé par devis',
      origine: 'CN',
      delaiEstimeJours: 12,
    });
    expect(JSON.stringify(fiche)).not.toContain('whatsapp');
    const fournisseurs = (await http.get('/v1/fournisseurs?pays=cn').expect(200)).body;
    expect(fournisseurs).toHaveLength(1);
    expect(fournisseurs[0]).not.toHaveProperty('contactInterne');
    expect((await http.get('/v1/fournisseurs?pays=CN&categorie=reseau&delaiMax=12').expect(200)).body).toEqual(
      fournisseurs,
    );
    expect((await http.get('/v1/fournisseurs?delaiMax=11').expect(200)).body).toEqual([]);
    await http.get('/v1/fournisseurs?delaiMax=-1').expect(422);
  });

  it('favoris persistants : ajout idempotent, liste, retrait', async () => {
    await http.put(`/v1/moi/favoris/${produitId}`).set(client).expect(204);
    await http.put(`/v1/moi/favoris/${produitId}`).set(client).expect(204);
    await http.put('/v1/moi/favoris/inconnu').set(client).expect(404);
    expect((await http.get('/v1/moi/favoris').set(client).expect(200)).body.map((p: { id: string }) => p.id)).toEqual([
      produitId,
    ]);
    await http.delete(`/v1/moi/favoris/${produitId}`).set(client).expect(204);
    expect((await http.get('/v1/moi/favoris').set(client).expect(200)).body).toEqual([]);
  });

  it('masquer le fournisseur retire ses produits du site et des favoris, sans les supprimer', async () => {
    await http.put(`/v1/moi/favoris/${produitId}`).set(client).expect(204);
    await http
      .post(`/v1/admin/catalogue/fournisseurs/${fournisseurId}/etat`)
      .set(admin)
      .send({ etat: 'masque' })
      .expect(201);
    expect((await http.get('/v1/produits').expect(200)).body.elements).toEqual([]);
    expect((await http.get('/v1/categories').expect(200)).body).toEqual([]);
    expect((await http.get('/v1/moi/favoris').set(client).expect(200)).body).toEqual([]);
    const tous = (await http.get('/v1/admin/catalogue/produits').set(admin).expect(200)).body;
    expect(tous.map((p: { id: string }) => p.id)).toContain(produitId);
    expect((await http.get('/v1/admin/catalogue/fournisseurs?etat=inconnu').set(admin).expect(422)).body.code).toBe(
      'donnees_invalides',
    );
  });

  it('modification de produit journalisée avec avant/après, prix et devise ensemble', async () => {
    await http.patch(`/v1/admin/catalogue/produits/${produitId}`).set(admin).send({ prixIndicatif: 1 }).expect(422);
    const p = (
      await http
        .patch(`/v1/admin/catalogue/produits/${produitId}`)
        .set(admin)
        .send({ titre: 'Routeur Wi-Fi 6 AX3000', prixIndicatif: null, devise: null })
        .expect(200)
    ).body;
    expect(p).toMatchObject({ titre: 'Routeur Wi-Fi 6 AX3000', prixIndicatif: null, etat: 'valide' });
    const j = await prisma.journalAudit.findFirstOrThrow({
      where: { action: 'catalogue.produit.modification', objetId: produitId },
    });
    expect(j.avant).toMatchObject({ titre: 'Routeur Wi-Fi 6', prixIndicatif: 45_000 });
    expect(j.apres).toMatchObject({ titre: 'Routeur Wi-Fi 6 AX3000', prixIndicatif: null });
  });
});
