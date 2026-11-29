import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MODULES } from '../app/modules';
import {
  actionsEtat,
  afficherMontant,
  cleValeur,
  corpsCategorie,
  corpsFournisseur,
  corpsProduit,
  liste,
  messageErreurEtat,
  montantEntier,
} from '../lib/catalogue';

const formulaire = (champs: Record<string, string>) => {
  const f = new FormData();
  for (const [cle, valeur] of Object.entries(champs)) f.set(cle, valeur);
  return f;
};

describe('catalogue admin : conversion des formulaires', () => {
  it('montants entiers : espaces acceptés, vide = null, décimales refusées (NaN)', () => {
    expect(montantEntier('45 000')).toBe(45_000);
    expect(montantEntier('45 000')).toBe(45_000);
    expect(montantEntier('')).toBeNull();
    expect(montantEntier('12,5')).toBeNaN();
    expect(montantEntier('-3')).toBeNaN();
  });

  it('listes sans doublon et coordonnées « clé : valeur »', () => {
    expect(liste('Blanc, Noir,\nBlanc, ')).toEqual(['Blanc', 'Noir']);
    expect(cleValeur('whatsapp : +86 1\nemail: a@b.cn')).toEqual({ whatsapp: '+86 1', email: 'a@b.cn' });
    expect(cleValeur('  ')).toBeNull();
  });

  it('produit : prix avec devise XOF par défaut ; sans prix, la devise est effacée', () => {
    const avecPrix = corpsProduit(
      formulaire({ titre: 'Routeur', categorieId: 'c', fournisseurId: 'f', prixIndicatif: '45 000', misEnAvant: 'on' }),
    );
    expect(avecPrix).toMatchObject({ prixIndicatif: 45_000, devise: 'XOF', misEnAvant: true, description: null });
    const sansPrix = corpsProduit(
      formulaire({ titre: 'Routeur', categorieId: 'c', fournisseurId: 'f', devise: 'XOF' }),
    );
    expect(sansPrix).toMatchObject({ prixIndicatif: null, devise: null, misEnAvant: false });
  });

  it('fournisseur et catégorie : normalisation pays, slugs, ordre', () => {
    expect(corpsFournisseur(formulaire({ nom: 'A', paysOrigine: 'cn', categories: 'Reseau, reseau' }))).toMatchObject({
      paysOrigine: 'CN',
      categories: ['reseau'],
      delaiMoyenJours: null,
      contactInterne: null,
    });
    expect(corpsCategorie(formulaire({ slug: 'Reseau', cleLibelle: 'categories.reseau' }))).toEqual({
      slug: 'reseau',
      cleLibelle: 'categories.reseau',
      ordre: 0,
      parentId: null,
    });
  });

  it('boutons d’état = transitions de la règle partagée, jamais l’état courant', () => {
    expect(actionsEtat('a_valider')).toEqual(['valide', 'masque']);
    expect(actionsEtat('valide')).not.toContain('valide');
  });

  it('affichage : montant formaté, tiret quand inconnu, messages d’erreur d’état', () => {
    expect(afficherMontant(45_000, 'XOF')).toBe('45 000 XOF');
    expect(afficherMontant(null, null)).toBe('—');
    expect(messageErreurEtat('fournisseur_non_valide')).toMatch(/fournisseur/);
    expect(messageErreurEtat(undefined)).toBeNull();
  });
});

describe('catalogue admin : écrans', () => {
  it('le module Catalogue est branché, réservé à l’admin', () => {
    const m = MODULES.find((x) => x.cle === 'catalogue');
    expect(m).toMatchObject({ lien: '/catalogue', roles: ['admin'] });
  });

  it('les boutons d’état n’affichent que les transitions permises', async () => {
    const { BoutonsEtat } = await import('../composants/catalogue/Elements');
    const html = renderToStaticMarkup(<BoutonsEtat type="produits" id="p1" etat="a_valider" />);
    expect(html).toContain('Valider');
    expect(html).toContain('Masquer');
    expect(html).not.toContain('Renvoyer en validation');
    expect(html).toContain('name="id" value="p1"');
  });

  it('le formulaire fournisseur prévient que les coordonnées internes ne sont jamais visibles du client', async () => {
    const { ChampsFournisseur } = await import('../composants/catalogue/Champs');
    const html = renderToStaticMarkup(<ChampsFournisseur valeurs={{ contactInterne: { whatsapp: '+86' } }} />);
    expect(html).toContain('jamais visibles du client');
    expect(html).toContain('whatsapp : +86');
  });

  it('chaque page du catalogue exige le rôle admin', () => {
    const dossier = fileURLToPath(new URL('../app/catalogue/', import.meta.url));
    const pages = (function parcourir(d: string): string[] {
      return readdirSync(d).flatMap((n) => {
        const c = join(d, n);
        return statSync(c).isDirectory() ? parcourir(c) : n === 'page.tsx' ? [c] : [];
      });
    })(dossier).filter((p) => !p.endsWith(`catalogue${'/'}page.tsx`));
    expect(pages.length).toBe(5);
    for (const p of pages) expect(readFileSync(p, 'utf8')).toMatch(/exigerRole\('admin'\)/);
  });
});
