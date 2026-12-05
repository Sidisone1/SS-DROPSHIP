import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AnalyseParcours } from '../composants/AnalyseParcours';
import {
  type Evenement,
  type Filtres,
  filtres,
  mesurer,
  peutAnalyser,
  pourcentage,
  signauxFictifs,
} from '../lib/parcours';

const base: Filtres = { parcours: 'lien', canal: 'tous', jours: 7 };
const e = (ordre: number, signal: Evenement['signal'], a: Partial<Evenement> = {}): Evenement => ({
  session: 'demo',
  jour: 0,
  ordre,
  canal: 'web',
  parcours: 'lien',
  signal,
  ...a,
});

describe('recette analyse agrégée', () => {
  it('filtre les paramètres inconnus et les doublons de query', () => {
    expect(filtres({ parcours: 'constructor', jours: '100', canal: ['web', 'app'] })).toEqual(base);
    expect(filtres({ parcours: 'fret', jours: '30', canal: 'app' })).toEqual({
      parcours: 'fret',
      jours: 30,
      canal: 'app',
    });
  });
  it('ne compte ni saut d’étapes ni doublon', () => {
    const r = mesurer([e(0, 1), e(1, 0), e(2, 0), e(7, 3), e(3, 1), e(5, 3), e(6, 2)], base);
    expect(r.etapes).toEqual([1, 1, 1, 1]);
    expect(r.taux).toBe(100);
    expect(r.jours.at(-1)?.web).toBe(1);
  });
  it('isole canal, parcours et dates, même si l’identifiant de session est identique', () => {
    const events = [
      e(0, 0),
      e(0, 0, { jour: -7, session: 'ancienne' }),
      e(1, 1, { canal: 'app' }),
      e(0, 0, { jour: 1 }),
      e(0, 0, { parcours: 'boutique' }),
    ];
    expect(mesurer(events, base).etapes).toEqual([1, 0, 0, 0]);
    expect(mesurer(events, { ...base, jours: 30 }).etapes).toEqual([2, 0, 0, 0]);
    expect(mesurer(events, { ...base, canal: 'app' }).taux).toBeNull();
    expect(mesurer(events, { ...base, jours: 30 }).jours).toHaveLength(30);
  });
  it('compte une friction uniquement après le départ et une fois par session', () => {
    expect(mesurer([e(1, 0), e(0, 'blocage'), e(2, 'blocage'), e(3, 'blocage')], base).blocages).toBe(1);
    expect(mesurer([e(0, 'blocage')], base).blocages).toBe(0);
  });
  it('présente les agrégats par canal et les périodes, pas de faux 0 % sans base', () => {
    expect(pourcentage(0, 0)).toBeNull();
    const valeurs = signauxFictifs();
    const web = mesurer(valeurs, { ...base, canal: 'web' });
    const app = mesurer(valeurs, { ...base, canal: 'app' });
    const tous = mesurer(valeurs, base);
    expect(tous.etapes[0]).toBe((web.etapes[0] ?? 0) + (app.etapes[0] ?? 0));
    expect(mesurer(valeurs, { ...base, jours: 30 }).etapes[0]).toBeGreaterThan(tous.etapes[0] ?? 0);
  });
  it('affiche le filtre et un équivalent textuel du graphique en simulation seulement', () => {
    const off = renderToStaticMarkup(<AnalyseParcours choix={base} simulation={false} />);
    const on = renderToStaticMarkup(<AnalyseParcours choix={base} simulation />);
    expect(off).toContain('Collecte désactivée');
    expect(off).not.toContain('Activité par jour');
    expect(on).toContain('Données fictives');
    expect(on).toContain('Lire les chiffres par jour');
    expect(on).toContain('name="canal"');
  });
  it('réserve le module à l’administration', () => {
    expect(peutAnalyser(['admin'])).toBe(true);
    for (const role of ['client', 'support', 'comptable', 'logistique', 'agent_achat', 'marketing'])
      expect(peutAnalyser([role])).toBe(false);
  });
});
