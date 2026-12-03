import { createHash } from 'node:crypto';
import { Body, Controller, Get, Post } from '@nestjs/common';
import { z } from 'zod';
import { Roles, Utilisateur, type UtilisateurConnecte } from '../auth/decorateurs.js';
import { conflit, introuvable } from '../commun/erreurs.js';
import { valider } from '../commun/validation.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const saisie = z.object({
  cle: z.uuid(),
  lien: z.url({ protocol: /^https?$/, hostname: z.regexes.domain }).max(2048),
  produit: z.string().trim().min(2).max(500),
  quantite: z.number().int().min(1).max(1000),
  variante: z.string().trim().max(120),
  destinataire: z.object({
    nom: z.string().trim().min(2).max(120),
    telephone: z
      .string()
      .trim()
      .regex(/^\+[1-9]\d{7,14}$/),
    adresse: z.string().trim().min(8).max(400),
  }),
});

const resume = {
  reference: true,
  etat: true,
  demande: { select: { description: true, liens: true, quantite: true, variante: true } },
  destinataire: { select: { nom: true, telephone: true, adresse: true } },
} satisfies Prisma.CommandeSelect;

@Controller()
export class DropshippingController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('moi/commandes-dropshipping')
  @Roles('client')
  lister(@Utilisateur() client: UtilisateurConnecte) {
    return this.prisma.commande.findMany({
      where: { clientId: client.id, destinataire: { isNot: null } },
      select: resume,
      orderBy: { creeLe: 'desc' },
      take: 50,
    });
  }

  @Post('moi/commandes-dropshipping')
  @Roles('client')
  async commander(@Utilisateur() client: UtilisateurConnecte, @Body() corps: unknown) {
    const d = valider(saisie, corps);
    const empreinte = createHash('sha256').update(client.id).update(d.cle).digest('hex');
    const reference = `DS-${empreinte.slice(0, 24).toUpperCase()}`;
    const compte = await this.prisma.utilisateur.findUnique({
      where: { id: client.id },
      select: { pays: { select: { deviseParDefaut: true } } },
    });
    if (!compte) throw introuvable('Compte introuvable.');

    try {
      return await this.prisma.commande.create({
        data: {
          reference,
          client: { connect: { id: client.id } },
          devise: compte.pays.deviseParDefaut,
          demande: {
            create: {
              reference: `DEM-${reference}`,
              client: { connect: { id: client.id } },
              mode: 'directe',
              description: d.produit,
              liens: [d.lien],
              quantite: d.quantite,
              variante: d.variante,
            },
          },
          destinataire: { create: d.destinataire },
          evenements: { create: { vers: 'devis_demande', acteurId: client.id } },
        },
        select: resume,
      });
    } catch (erreur) {
      if (!(erreur instanceof Prisma.PrismaClientKnownRequestError) || erreur.code !== 'P2002') throw erreur;
      const commande = await this.prisma.commande.findUnique({
        where: { reference, clientId: client.id },
        select: resume,
      });
      if (!commande) throw erreur;
      const { demande, destinataire } = commande;
      if (
        demande.description !== d.produit ||
        demande.liens[0] !== d.lien ||
        demande.quantite !== d.quantite ||
        demande.variante !== d.variante ||
        destinataire?.nom !== d.destinataire.nom ||
        destinataire.telephone !== d.destinataire.telephone ||
        destinataire.adresse !== d.destinataire.adresse
      ) {
        throw conflit(
          'commande_deja_enregistree',
          'Cette commande a déjà été enregistrée. Rechargez la page pour en créer une nouvelle.',
        );
      }
      return commande;
    }
  }

  @Get('admin/commandes-dropshipping')
  @Roles('admin', 'agent_achat', 'logistique')
  file() {
    return this.prisma.commande.findMany({
      where: { destinataire: { isNot: null } },
      select: resume,
      orderBy: { creeLe: 'desc' },
      take: 50,
    });
  }
}
