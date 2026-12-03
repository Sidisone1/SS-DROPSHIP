import { Controller, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../auth/decorateurs.js';
import { valider } from '../commun/validation.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Roles('admin', 'comptable')
@Controller('admin/finance')
export class FinanceController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async mouvements(@Query('page') page?: string) {
    const numero = valider(z.coerce.number().int().min(1).max(100000), page ?? '1');
    const mouvements = await this.prisma.ecritureLedger.findMany({
      where: { compte: { type: 'client_principal' } },
      orderBy: [{ creeLe: 'desc' }, { id: 'desc' }],
      skip: (numero - 1) * 50,
      take: 51,
      select: {
        id: true,
        montant: true,
        devise: true,
        creeLe: true,
        transaction: { select: { id: true, type: true } },
      },
    });
    return {
      mouvements: mouvements.slice(0, 50).map((e) => ({ ...e, montant: e.montant.toString() })),
      pageSuivante: mouvements.length > 50,
    };
  }
}
