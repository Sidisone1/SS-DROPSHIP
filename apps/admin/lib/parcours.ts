// Recette de l’analyse : aucune collecte, aucun identifiant réel, aucune dépendance réseau.
export const parcours = {
  lien: {
    titre: 'Commande par lien',
    etapes: ['Lien ouvert', 'Aperçu trouvé', 'Demande commencée', 'Demande envoyée'],
    probleme: 'Lien non reconnu',
  },
  boutique: {
    titre: 'Boutique',
    etapes: ['Catalogue ouvert', 'Produit consulté', 'Ajout au panier', 'Commande envoyée'],
    probleme: 'Produit indisponible',
  },
  fret: {
    titre: 'Demande de fret',
    etapes: ['Calculateur ouvert', 'Calcul obtenu', 'Formulaire ouvert', 'Demande envoyée'],
    probleme: 'Calcul impossible',
  },
} as const;

export type Parcours = keyof typeof parcours;
export type Canal = 'web' | 'app';
type Signal = 0 | 1 | 2 | 3 | 'blocage';
export type Evenement = Readonly<{
  session: string;
  jour: number;
  ordre: number;
  canal: Canal;
  parcours: Parcours;
  signal: Signal;
}>;
export type Filtres = { parcours: Parcours; canal: Canal | 'tous'; jours: 7 | 30 };

export function filtres(q: Record<string, string | string[] | undefined>): Filtres {
  return {
    parcours: q.parcours === 'boutique' || q.parcours === 'fret' ? q.parcours : 'lien',
    canal: q.canal === 'web' || q.canal === 'app' ? q.canal : 'tous',
    jours: q.jours === '30' ? 30 : 7,
  };
}

export const peutAnalyser = (roles: readonly string[]) => roles.includes('admin');
export const pourcentage = (valeur: number, base: number) => (base > 0 ? Math.round((valeur / base) * 100) : null);

/** Une session franchit une étape une seule fois, seulement après les étapes précédentes. */
export function mesurer(evenements: readonly Evenement[], choix: Filtres) {
  const etapes = [0, 0, 0, 0];
  const jours = Array.from({ length: choix.jours }, (_, i) => ({ jour: i - choix.jours + 1, web: 0, app: 0 }));
  const ouverts = new Map<string, number>();
  const blocages = new Set<string>();
  const actifs = new Set<string>();
  const selection = evenements.filter(
    (e) =>
      e.jour <= 0 &&
      e.jour > -choix.jours &&
      e.parcours === choix.parcours &&
      (choix.canal === 'tous' || choix.canal === e.canal),
  );
  for (const e of selection.sort((a, b) => a.jour - b.jour || a.ordre - b.ordre)) {
    const cle = `${e.canal}:${e.session}`;
    const actif = `${e.jour}:${cle}`;
    if (!actifs.has(actif)) {
      actifs.add(actif);
      const jour = jours[e.jour + choix.jours - 1];
      if (jour) jour[e.canal]++;
    }
    const suivante = ouverts.get(cle) ?? 0;
    if (e.signal === 'blocage') {
      if (suivante > 0) blocages.add(cle);
    } else if (e.signal === suivante) {
      ouverts.set(cle, suivante + 1);
      etapes[e.signal] = (etapes[e.signal] ?? 0) + 1;
    }
  }
  return { etapes, jours, blocages: blocages.size, taux: pourcentage(etapes[3] ?? 0, etapes[0] ?? 0) };
}

/** Généré de façon déterministe. 0 = dernier jour de la simulation. */
export function signauxFictifs(): Evenement[] {
  const events: Evenement[] = [];
  const canaux: Canal[] = ['web', 'app'];
  const cles: Parcours[] = ['lien', 'boutique', 'fret'];
  for (const [p, type] of cles.entries()) {
    for (let jour = -29; jour <= 0; jour++) {
      for (const [c, canal] of canaux.entries()) {
        const volume = 9 + ((p * 7 + (jour + 30) * 11 + c * 5) % 19) + (c === 0 ? 8 : 0);
        for (let i = 0; i < volume; i++) {
          const session = `demo-${p}-${jour}-${c}-${i}`;
          const max = i % (p + 5) === 0 ? 1 : i % 4 === c ? 2 : i % 3 === 1 ? 3 : 4;
          for (const signal of [0, 1, 2, 3] as const) {
            if (signal < max) events.push({ session, jour, canal, parcours: type, signal, ordre: signal });
          }
          if (max === 1) events.push({ session, jour, canal, parcours: type, signal: 'blocage', ordre: 4 });
        }
      }
    }
  }
  return events;
}
