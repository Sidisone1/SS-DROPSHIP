export const DESTINATIONS_BANNIERE = {
  services: { label: 'Services d’achat', url: '/#services-achat' },
  inscription: { label: 'Inscription', url: '/inscription' },
  connexion: { label: 'Connexion', url: '/connexion' },
} as const;

export const VISUELS_BANNIERE = { box: 'Colis', store: 'Boutique', truck: 'Transport' } as const;
export type BanniereAccueil = {
  titre: string;
  texte: string;
  bouton: string;
  destination: keyof typeof DESTINATIONS_BANNIERE;
  visuel: keyof typeof VISUELS_BANNIERE;
  active: boolean;
};
