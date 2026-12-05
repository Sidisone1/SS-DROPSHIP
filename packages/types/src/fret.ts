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
