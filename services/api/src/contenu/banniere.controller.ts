import { Body, Controller, Get, Put } from '@nestjs/common';
import { DESTINATIONS_BANNIERE, VISUELS_BANNIERE } from '@ss-dropship/types';
import { z } from 'zod';
import { Public, Roles, Utilisateur, type UtilisateurConnecte } from '../auth/decorateurs.js';
import { valider } from '../commun/validation.js';
import { PrismaService } from '../prisma/prisma.service.js';

const cle = 'contenu.banniere.accueil';
const saisie = z.strictObject({
  titre: z.string().trim().min(1).max(64),
  texte: z.string().trim().max(130),
  bouton: z.string().trim().min(1).max(36),
  destination: z.enum(Object.keys(DESTINATIONS_BANNIERE) as [keyof typeof DESTINATIONS_BANNIERE]),
  visuel: z.enum(Object.keys(VISUELS_BANNIERE) as [keyof typeof VISUELS_BANNIERE]),
  active: z.boolean(),
});
const versionCourante = {
  where: { cle, paysCode: null },
  orderBy: [{ valableDepuis: 'desc' as const }, { creeLe: 'desc' as const }, { id: 'desc' as const }],
  select: { valeur: true },
};

@Controller()
export class BanniereController {
  constructor(private readonly prisma: PrismaService) {}

  private async lire() {
    const version = await this.prisma.parametre.findFirst(versionCourante);
    const banniere = saisie.safeParse(version?.valeur);
    return banniere.success ? banniere.data : null;
  }

  @Public()
  @Get('contenu/banniere')
  async afficher() {
    const banniere = await this.lire();
    return { banniere: banniere?.active ? banniere : null };
  }

  @Roles('admin', 'marketing')
  @Get('admin/contenu/banniere')
  async edition() {
    return { banniere: await this.lire() };
  }

  @Roles('admin', 'marketing')
  @Put('admin/contenu/banniere')
  async sauvegarder(@Body() corps: unknown, @Utilisateur() utilisateur: UtilisateurConnecte) {
    const banniere = valider(saisie, corps);
    await this.prisma.$transaction(async (tx) => {
      const avant = await tx.parametre.findFirst(versionCourante);
      const version = await tx.parametre.create({ data: { cle, valeur: banniere, modifieParId: utilisateur.id } });
      await tx.journalAudit.create({
        data: {
          acteurId: utilisateur.id,
          roleActeur: utilisateur.roles.includes('admin') ? 'admin' : 'marketing',
          action: 'banniere.modification',
          objetType: 'banniere',
          objetId: version.id,
          avant: avant?.valeur === null ? undefined : avant?.valeur,
          apres: banniere,
        },
      });
    });
    return { banniere };
  }
}
