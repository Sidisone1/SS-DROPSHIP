import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ETATS_VALIDATION,
  type EtatValidation,
  produitValidable,
  transitionValidationAutorisee,
} from '@ss-dropship/types';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import { Roles, Utilisateur, type UtilisateurConnecte } from '../auth/decorateurs.js';
import { conflit, introuvable, invalide } from '../commun/erreurs.js';
import { valider } from '../commun/validation.js';
import { PrismaService } from '../prisma/prisma.service.js';

// ─── Schémas de saisie ─────────────────────────────────────────────────────
const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Minuscules, chiffres et tirets uniquement.')
  .max(60);
const pays = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .pipe(z.string().regex(/^[A-Z]{2}$/, 'Code pays ISO à 2 lettres.'));

const categorieCreation = z.object({
  slug,
  cleLibelle: z.string().trim().min(1).max(120),
  ordre: z.number().int().min(0).max(10_000).default(0),
  parentId: z.string().min(1).nullable().optional(),
});
const categorieModification = categorieCreation.partial().refine((o) => Object.keys(o).length > 0, 'Aucun champ.');

const fournisseurCreation = z.object({
  nom: z.string().trim().min(2).max(120),
  paysOrigine: pays,
  ville: z.string().trim().max(120).nullable().optional(),
  categories: z.array(slug).max(30).default([]),
  delaiMoyenJours: z.number().int().min(0).max(365).nullable().optional(),
  /** Coordonnées internes : jamais renvoyées par les routes client. */
  contactInterne: z.record(z.string().max(60), z.string().max(500)).nullable().optional(),
});
const fournisseurModification = fournisseurCreation.partial().refine((o) => Object.keys(o).length > 0, 'Aucun champ.');

const produitChamps = z.object({
  titre: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).nullable().optional(),
  categorieId: z.string().min(1),
  fournisseurId: z.string().min(1),
  /** Montant entier en unité mineure (XOF n'a pas de décimale) ; affiché comme indicatif (US-CAT-03). */
  prixIndicatif: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable().optional(),
  devise: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable()
    .optional(),
  variantes: z.array(z.string().trim().min(1).max(80)).max(50).optional(),
  medias: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
  misEnAvant: z.boolean().optional(),
});
const prixCoherent = (o: { prixIndicatif?: number | null; devise?: string | null }) =>
  (o.prixIndicatif === undefined || o.prixIndicatif === null) === (o.devise === undefined || o.devise === null);
const produitCreation = produitChamps.refine(prixCoherent, {
  message: 'Le prix indicatif et sa devise vont ensemble.',
  path: ['devise'],
});
const produitModification = produitChamps
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'Aucun champ.')
  .refine((o) => !('prixIndicatif' in o || 'devise' in o) || prixCoherent(o), {
    message: 'Le prix indicatif et sa devise se modifient ensemble.',
    path: ['devise'],
  });

const changementEtat = z.object({ etat: z.enum(ETATS_VALIDATION) });
const filtreEtat = (valeur?: string): EtatValidation | undefined => {
  if (valeur === undefined) return undefined;
  if (!(ETATS_VALIDATION as readonly string[]).includes(valeur)) throw invalide('État de validation inconnu.');
  return valeur as EtatValidation;
};

// ─── Sorties ───────────────────────────────────────────────────────────────
type ProduitBrut = {
  id: string;
  titre: string;
  description: string | null;
  categorieId: string;
  fournisseurId: string | null;
  prixIndicatif: bigint | null;
  devise: string | null;
  variantes: unknown;
  medias: string[];
  misEnAvant: boolean;
  etat: EtatValidation;
  creeLe: Date;
  majLe: Date;
};
const exposerProduitAdmin = (p: ProduitBrut) => ({
  ...p,
  prixIndicatif: p.prixIndicatif === null ? null : Number(p.prixIndicatif),
});

const estConflitUnicite = (e: unknown) => (e as { code?: string } | null)?.code === 'P2002';

/**
 * Gestion du catalogue par l'administrateur (US-CAT-06) : catégories, fournisseurs et produits.
 * Pas de suppression : on masque. Chaque modification est journalisée (D-007).
 */
@Roles('admin')
@Controller('admin/catalogue')
export class CatalogueAdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private journaliser(
    admin: UtilisateurConnecte,
    action: string,
    objetType: string,
    objetId: string,
    avant?: unknown,
    apres?: unknown,
  ) {
    return this.audit.journaliser({
      acteurId: admin.id,
      roleActeur: 'admin',
      action,
      objetType,
      objetId,
      avant,
      apres,
    });
  }

  // ─── Catégories ──────────────────────────────────────────────────────────
  @Get('categories')
  async listerCategories() {
    const categories = await this.prisma.categorie.findMany({
      orderBy: [{ ordre: 'asc' }, { slug: 'asc' }],
      include: { _count: { select: { produits: true } } },
    });
    return categories.map(({ _count, ...c }) => ({ ...c, nombreProduits: _count.produits }));
  }

  @Post('categories')
  async creerCategorie(@Body() corps: unknown, @Utilisateur() admin: UtilisateurConnecte) {
    const donnees = valider(categorieCreation, corps);
    if (donnees.parentId) await this.categorieExiste(donnees.parentId);
    try {
      const categorie = await this.prisma.categorie.create({ data: donnees });
      await this.journaliser(admin, 'catalogue.categorie.creation', 'Categorie', categorie.id, undefined, categorie);
      return categorie;
    } catch (e) {
      if (estConflitUnicite(e)) throw conflit('slug_existant', 'Ce slug de catégorie existe déjà.');
      throw e;
    }
  }

  @Patch('categories/:id')
  async modifierCategorie(@Param('id') id: string, @Body() corps: unknown, @Utilisateur() admin: UtilisateurConnecte) {
    const donnees = valider(categorieModification, corps);
    const avant = await this.categorieExiste(id);
    if (donnees.parentId) {
      if (donnees.parentId === id) throw invalide('Une catégorie ne peut pas être sa propre parente.');
      await this.categorieExiste(donnees.parentId);
    }
    try {
      const apres = await this.prisma.categorie.update({ where: { id }, data: donnees });
      await this.journaliser(admin, 'catalogue.categorie.modification', 'Categorie', id, avant, apres);
      return apres;
    } catch (e) {
      if (estConflitUnicite(e)) throw conflit('slug_existant', 'Ce slug de catégorie existe déjà.');
      throw e;
    }
  }

  // ─── Fournisseurs ────────────────────────────────────────────────────────
  @Get('fournisseurs')
  async listerFournisseurs(@Query('etat') etat?: string) {
    const filtre = filtreEtat(etat);
    return this.prisma.fournisseur.findMany({
      where: filtre ? { etat: filtre } : {},
      orderBy: [{ etat: 'asc' }, { nom: 'asc' }],
      take: 200,
    });
  }

  @Post('fournisseurs')
  async creerFournisseur(@Body() corps: unknown, @Utilisateur() admin: UtilisateurConnecte) {
    const { contactInterne, ...donnees } = valider(fournisseurCreation, corps);
    // Toujours « à valider » à la création : jamais visible côté client sans validation explicite.
    const fournisseur = await this.prisma.fournisseur.create({
      data: { ...donnees, contactInterne: contactInterne ?? undefined, etat: 'a_valider' },
    });
    await this.journaliser(
      admin,
      'catalogue.fournisseur.creation',
      'Fournisseur',
      fournisseur.id,
      undefined,
      fournisseur,
    );
    return fournisseur;
  }

  @Get('fournisseurs/:id')
  async lireFournisseur(@Param('id') id: string) {
    return this.fournisseurExiste(id);
  }

  @Patch('fournisseurs/:id')
  async modifierFournisseur(
    @Param('id') id: string,
    @Body() corps: unknown,
    @Utilisateur() admin: UtilisateurConnecte,
  ) {
    const { contactInterne, ...donnees } = valider(fournisseurModification, corps);
    const avant = await this.fournisseurExiste(id);
    const apres = await this.prisma.fournisseur.update({
      where: { id },
      data: {
        ...donnees,
        ...(contactInterne !== undefined ? { contactInterne: contactInterne ?? undefined } : {}),
      },
    });
    await this.journaliser(admin, 'catalogue.fournisseur.modification', 'Fournisseur', id, avant, apres);
    return apres;
  }

  @Post('fournisseurs/:id/etat')
  async changerEtatFournisseur(
    @Param('id') id: string,
    @Body() corps: unknown,
    @Utilisateur() admin: UtilisateurConnecte,
  ) {
    const { etat } = valider(changementEtat, corps);
    const avant = await this.fournisseurExiste(id);
    if (!transitionValidationAutorisee(avant.etat, etat)) {
      throw conflit('transition_interdite', `Passage de « ${avant.etat} » à « ${etat} » non autorisé.`);
    }
    const apres = await this.prisma.fournisseur.update({ where: { id }, data: { etat } });
    await this.journaliser(admin, 'catalogue.fournisseur.etat', 'Fournisseur', id, { etat: avant.etat }, { etat });
    return apres;
  }

  // ─── Produits ────────────────────────────────────────────────────────────
  @Get('produits')
  async listerProduits(@Query('etat') etat?: string, @Query('q') q?: string) {
    const filtre = filtreEtat(etat);
    const produits = await this.prisma.produit.findMany({
      where: {
        ...(filtre ? { etat: filtre } : {}),
        ...(q?.trim() ? { titre: { contains: q.trim(), mode: 'insensitive' } } : {}),
      },
      orderBy: { majLe: 'desc' },
      take: 100,
    });
    return produits.map(exposerProduitAdmin);
  }

  @Post('produits')
  async creerProduit(@Body() corps: unknown, @Utilisateur() admin: UtilisateurConnecte) {
    const donnees = valider(produitCreation, corps);
    await this.categorieExiste(donnees.categorieId);
    await this.fournisseurExiste(donnees.fournisseurId);
    const produit = await this.prisma.produit.create({
      data: {
        ...donnees,
        prixIndicatif: donnees.prixIndicatif == null ? null : BigInt(donnees.prixIndicatif),
        etat: 'a_valider',
      },
    });
    const sortie = exposerProduitAdmin(produit);
    await this.journaliser(admin, 'catalogue.produit.creation', 'Produit', produit.id, undefined, sortie);
    return sortie;
  }

  @Get('produits/:id')
  async lireProduit(@Param('id') id: string) {
    const p = await this.prisma.produit.findUnique({ where: { id } });
    if (!p) throw introuvable('Produit introuvable.');
    return exposerProduitAdmin(p);
  }

  @Patch('produits/:id')
  async modifierProduit(@Param('id') id: string, @Body() corps: unknown, @Utilisateur() admin: UtilisateurConnecte) {
    const donnees = valider(produitModification, corps);
    const avant = await this.prisma.produit.findUnique({ where: { id } });
    if (!avant) throw introuvable('Produit introuvable.');
    if (donnees.categorieId) await this.categorieExiste(donnees.categorieId);
    if (donnees.fournisseurId) await this.fournisseurExiste(donnees.fournisseurId);
    const { prixIndicatif, ...reste } = donnees;
    const apres = await this.prisma.produit.update({
      where: { id },
      data: {
        ...reste,
        ...(prixIndicatif !== undefined
          ? { prixIndicatif: prixIndicatif === null ? null : BigInt(prixIndicatif) }
          : {}),
      },
    });
    const sortie = exposerProduitAdmin(apres);
    await this.journaliser(admin, 'catalogue.produit.modification', 'Produit', id, exposerProduitAdmin(avant), sortie);
    return sortie;
  }

  @Post('produits/:id/etat')
  async changerEtatProduit(@Param('id') id: string, @Body() corps: unknown, @Utilisateur() admin: UtilisateurConnecte) {
    const { etat } = valider(changementEtat, corps);
    const avant = await this.prisma.produit.findUnique({
      where: { id },
      include: { fournisseur: { select: { etat: true } } },
    });
    if (!avant) throw introuvable('Produit introuvable.');
    if (!transitionValidationAutorisee(avant.etat, etat)) {
      throw conflit('transition_interdite', `Passage de « ${avant.etat} » à « ${etat} » non autorisé.`);
    }
    if (etat === 'valide' && !produitValidable(avant.fournisseur?.etat ?? null)) {
      throw conflit('fournisseur_non_valide', 'Validez d’abord le fournisseur de ce produit.');
    }
    const apres = await this.prisma.produit.update({ where: { id }, data: { etat } });
    await this.journaliser(admin, 'catalogue.produit.etat', 'Produit', id, { etat: avant.etat }, { etat });
    return exposerProduitAdmin(apres);
  }

  // ─── Utilitaires ─────────────────────────────────────────────────────────
  private async categorieExiste(id: string) {
    const c = await this.prisma.categorie.findUnique({ where: { id } });
    if (!c) throw introuvable('Catégorie introuvable.');
    return c;
  }

  private async fournisseurExiste(id: string) {
    const f = await this.prisma.fournisseur.findUnique({ where: { id } });
    if (!f) throw introuvable('Fournisseur introuvable.');
    return f;
  }
}
