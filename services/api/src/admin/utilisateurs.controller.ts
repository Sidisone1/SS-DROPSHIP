import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ROLES_DELEGUES } from '@ss-dropship/types';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import { Roles, Utilisateur, type UtilisateurConnecte } from '../auth/decorateurs.js';
import { SessionsService } from '../auth/sessions.service.js';
import { conflit, interdit, introuvable } from '../commun/erreurs.js';
import { valider } from '../commun/validation.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Gestion des utilisateurs (US-AUT-07, US-ADM-05) — rôle admin, double authentification active. */
@Roles('admin')
@Controller('admin/utilisateurs')
export class UtilisateursAdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async rechercher(@Query('q') q?: string) {
    const terme = valider(z.string().trim().max(254).optional(), q);
    return this.prisma.utilisateur.findMany({
      where: terme
        ? {
            OR: [
              { nom: { contains: terme, mode: 'insensitive' } },
              { email: { contains: terme.toLowerCase() } },
              { telephone: { contains: terme } },
            ],
          }
        : {},
      select: {
        id: true,
        nom: true,
        telephone: true,
        email: true,
        etat: true,
        roles: true,
        mfaActive: true,
        adminPrincipal: true,
        creeLe: true,
      },
      orderBy: { creeLe: 'desc' },
      take: 50,
    });
  }

  @Put(':id/roles')
  async changerRoles(@Param('id') id: string, @Body() corps: unknown, @Utilisateur() admin: UtilisateurConnecte) {
    if (!admin.adminPrincipal)
      throw interdit('admin_principal_requis', 'Seul l’administrateur principal peut attribuer les rôles.');
    if (id === admin.id) {
      throw interdit('auto_retrait_admin', 'Vous ne pouvez pas retirer votre propre rôle administrateur.');
    }
    const { roles } = valider(
      z.object({ roles: z.array(z.enum(Object.keys(ROLES_DELEGUES) as (keyof typeof ROLES_DELEGUES)[])).min(1) }),
      corps,
    );
    return this.prisma.$transaction(async (tx) => {
      const avant = await tx.utilisateur.findUnique({ where: { id }, select: { roles: true } });
      if (!avant) throw introuvable('Utilisateur introuvable.');
      const nouveauxRoles = [...new Set(roles)];
      const { count } = await tx.utilisateur.updateMany({
        where: { id, roles: { equals: avant.roles }, adminPrincipal: false },
        data: { roles: nouveauxRoles },
      });
      if (!count) throw conflit('roles_modifies', 'Les rôles ont changé. Rechargez la page.');
      await this.sessions.fermerToutes(id, tx);
      await this.audit.journaliser(
        {
          acteurId: admin.id,
          roleActeur: 'admin',
          action: 'role.attribution',
          objetType: 'Utilisateur',
          objetId: id,
          avant: { roles: avant.roles },
          apres: { roles: nouveauxRoles },
        },
        tx,
      );
      return { id, roles: nouveauxRoles };
    });
  }

  @Post(':id/suspension')
  @HttpCode(204)
  async suspendre(@Param('id') id: string, @Utilisateur() admin: UtilisateurConnecte) {
    if (id === admin.id) throw interdit('auto_suspension', 'Vous ne pouvez pas suspendre votre propre compte.');
    const cible = await this.prisma.utilisateur.findUnique({ where: { id }, select: { adminPrincipal: true } });
    if (cible?.adminPrincipal) throw interdit('suspension_admin_principal', 'Ce compte est protégé.');
    const { count } = await this.prisma.utilisateur.updateMany({
      where: { id, etat: 'actif', adminPrincipal: false },
      data: { etat: 'suspendu' },
    });
    if (!count) throw introuvable('Utilisateur actif introuvable.');
    await this.sessions.fermerToutes(id);
    await this.audit.journaliser({
      acteurId: admin.id,
      roleActeur: 'admin',
      action: 'compte.suspension',
      objetType: 'Utilisateur',
      objetId: id,
    });
  }
}
