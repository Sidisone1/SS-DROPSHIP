import { createHash } from 'node:crypto';
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { calculerMesuresFret } from '@ss-dropship/types';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import { Roles, Utilisateur, type UtilisateurConnecte } from '../auth/decorateurs.js';
import { conflit, introuvable } from '../commun/erreurs.js';
import { valider } from '../commun/validation.js';
import { PrismaService } from '../prisma/prisma.service.js';

const saisie = z
  .object({
    cle: z.uuid(),
    origine: z.string().trim().min(2).max(80),
    destination: z.string().trim().min(2).max(80),
    mode: z.enum(['avion', 'bateau']),
    transporteur: z.enum(['', 'Partenaire SS DROPSHIP', 'DHL', 'Autre transporteur']),
    emballage: z.enum(['Carton', 'Palette', 'Caisse', 'Autre']),
    quantite: z.number().int().min(1).max(10000),
    kg: z.number().min(0.01),
    longueurCm: z.number().min(0.01),
    largeurCm: z.number().min(0.01),
    hauteurCm: z.number().min(0.01),
  })
  .refine((d) => calculerMesuresFret(d) !== null, 'Vérifiez les mesures du colis.');

const resume = {
  reference: true,
  origine: true,
  destination: true,
  mode: true,
  transporteur: true,
  emballage: true,
  quantite: true,
  poidsTotalKg: true,
  volumeTotalM3: true,
  etat: true,
  creeLe: true,
  priseLe: true,
} as const;

@Controller()
export class FretController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get('moi/demandes-fret')
  @Roles('client')
  mesDemandes(@Utilisateur() client: UtilisateurConnecte) {
    return this.prisma.demandeFret.findMany({
      where: { clientId: client.id },
      select: resume,
      orderBy: [{ creeLe: 'desc' }, { reference: 'desc' }],
      take: 50,
    });
  }

  @Post('moi/demandes-fret')
  @Roles('client')
  async enregistrer(@Utilisateur() client: UtilisateurConnecte, @Body() corps: unknown) {
    const d = valider(saisie, corps);
    const mesures = calculerMesuresFret(d);
    if (!mesures) throw conflit('mesures_invalides', 'Vérifiez les mesures du colis.');
    const empreinte = createHash('sha256').update(JSON.stringify(d)).digest('hex');
    const reference =
      'FRET-' +
      createHash('sha256')
        .update(`${client.id}:${d.cle}`)
        .digest('hex')
        .slice(0, 20)
        .toUpperCase();
    await this.prisma.demandeFret.createMany({
      data: { ...d, ...mesures, empreinte, reference, clientId: client.id },
      skipDuplicates: true,
    });
    const enregistree = await this.prisma.demandeFret.findUnique({
      where: { clientId_cle: { clientId: client.id, cle: d.cle } },
      select: { ...resume, empreinte: true },
    });
    if (!enregistree || enregistree.empreinte !== empreinte) {
      throw conflit(
        'demande_deja_enregistree',
        'Cette demande a déjà été enregistrée. Recalculez pour en créer une nouvelle.',
      );
    }
    const { empreinte: _, ...visible } = enregistree;
    return visible;
  }

  @Get('admin/demandes-fret')
  @Roles('admin', 'logistique')
  file() {
    return this.prisma.demandeFret.findMany({
      select: { ...resume, kg: true, longueurCm: true, largeurCm: true, hauteurCm: true },
      orderBy: [{ etat: 'asc' }, { creeLe: 'desc' }, { reference: 'desc' }],
      take: 50,
    });
  }

  @Post('admin/demandes-fret/:reference/prise-en-charge')
  @Roles('admin', 'logistique')
  priseEnCharge(@Param('reference') reference: string, @Utilisateur() agent: UtilisateurConnecte) {
    if (!/^FRET-[A-F0-9]{20}$/.test(reference)) throw introuvable('Demande de fret introuvable.');
    return this.prisma.$transaction(async (tx) => {
      const priseLe = new Date();
      const changement = await tx.demandeFret.updateMany({
        where: { reference, etat: 'en_attente' },
        data: { etat: 'en_etude', priseLe },
      });
      const demande = await tx.demandeFret.findUnique({ where: { reference }, select: resume });
      if (!demande) throw introuvable('Demande de fret introuvable.');
      if (changement.count === 1)
        await this.audit.journaliser(
          {
            acteurId: agent.id,
            roleActeur: agent.roles.includes('admin') ? 'admin' : 'logistique',
            action: 'fret.prise_en_charge',
            objetType: 'DemandeFret',
            objetId: reference,
            avant: { etat: 'en_attente' },
            apres: { etat: 'en_etude', priseLe: priseLe.toISOString() },
          },
          tx,
        );
      return demande;
    });
  }
}
