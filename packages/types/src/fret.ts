/** Calcul physique uniquement. La tarification et le poids facturable dépendent du transporteur. */
export function calculerMesuresFret(mesures: {
  quantite: number;
  kg: number;
  longueurCm: number;
  largeurCm: number;
  hauteurCm: number;
}): { poidsTotalKg: number; volumeTotalM3: number } | null {
  const { quantite, kg, longueurCm, largeurCm, hauteurCm } = mesures;
  if (!Number.isSafeInteger(quantite) || quantite < 1 || quantite > 10_000) return null;
  if (![kg, longueurCm, largeurCm, hauteurCm].every((valeur) => Number.isFinite(valeur) && valeur >= 0.01)) {
    return null;
  }
  const poidsTotalKg = kg * quantite;
  const volumeTotalM3 = (longueurCm * largeurCm * hauteurCm * quantite) / 1_000_000;
  if (![poidsTotalKg, volumeTotalM3].every((valeur) => Number.isFinite(valeur) && valeur <= 100_000_000)) return null;
  return { poidsTotalKg, volumeTotalM3 };
}

/** Données communes exposées à l’acheteur et à la logistique, sans contact privé. */
export interface ResumeDemandeFret {
  reference: string;
  origine: string;
  destination: string;
  mode: 'avion' | 'bateau';
  transporteur: string;
  emballage: string;
  quantite: number;
  poidsTotalKg: number;
  volumeTotalM3: number;
  etat: 'en_attente' | 'en_etude';
  creeLe: string;
  priseLe: string | null;
}

export const etatsFret = {
  en_attente: 'En attente de prise en charge',
  en_etude: 'En étude par l’équipe SS DROPSHIP',
} as const;
