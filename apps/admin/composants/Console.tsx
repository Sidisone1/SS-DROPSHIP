import Link from 'next/link';
import type { ReactNode } from 'react';
import { deconnecter } from '../app/actions';

type Profil = { nom: string; roles: readonly string[] };
type Section = 'accueil' | 'analyse';
export type IconeConsole = 'grille' | 'graphe' | 'fret' | 'wallet' | 'commande' | 'equipe' | 'sortie';

const traces: Record<IconeConsole, string> = {
  grille: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  graphe: 'M3 3v18h18 M7 17l4-5 3 2 6-7',
  fret: 'M2 6h12v11H2z M14 9h4l4 4v4h-8 M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  wallet: 'M3 5h16v14H3z M3 8h17v9 M20 10h-6v5h6',
  commande: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
  equipe: 'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M3 21v-2c0-3 3-5 7-5s7 2 7 5v2 M17 7a4 4 0 0 1 0 7 M19 16c2 1 3 2 3 5',
  sortie: 'M14 3H4v18h10 M9 12h13 M18 8l4 4-4 4',
};

export function Glyphe({ nom }: { nom: IconeConsole }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="18"
      height="18"
    >
      <path d={traces[nom]} />
    </svg>
  );
}

export function Console({
  profil,
  section,
  analyse,
  transport,
  finance,
  commandes,
  principal,
  children,
}: {
  profil: Profil;
  section: Section;
  analyse: boolean;
  transport: boolean;
  finance: boolean;
  commandes: boolean;
  principal: boolean;
  children: ReactNode;
}) {
  const liens: { titre: string; href: string; icone: IconeConsole; actif?: boolean }[] = [
    { titre: 'Vue d’ensemble', href: '/tableau-de-bord', icone: 'grille', actif: section === 'accueil' },
  ];
  if (analyse)
    liens.push({
      titre: 'Analyse des parcours',
      href: '/tableau-de-bord/analyse',
      icone: 'graphe',
      actif: section === 'analyse',
    });
  if (transport) liens.push({ titre: 'Demandes de fret', href: '/tableau-de-bord/fret', icone: 'fret' });
  if (finance) liens.push({ titre: 'Wallet et paiements', href: '/tableau-de-bord#wallet', icone: 'wallet' });
  if (commandes)
    liens.push({ titre: 'Commandes pour des clients', href: '/tableau-de-bord#dropshipping', icone: 'commande' });
  if (principal) liens.push({ titre: 'Attribution des rôles', href: '/tableau-de-bord#utilisateurs', icone: 'equipe' });
  return (
    <div className="console">
      <a href="#console-contenu" className="console-saut">
        Aller au contenu
      </a>
      <header className="console-entete">
        <Link className="console-marque" href="/tableau-de-bord">
          <span className="console-logo" aria-hidden="true">
            <Glyphe nom="commande" />
          </span>
          <span>
            SS DROPSHIP <small>Back-office</small>
          </span>
        </Link>
        <div className="console-profil">
          <span>{profil.nom}</span>
          <form action={deconnecter}>
            <button type="submit" className="console-sortie" aria-label="Se déconnecter" title="Se déconnecter">
              <Glyphe nom="sortie" />
            </button>
          </form>
        </div>
      </header>
      <div className="console-corps">
        <aside className="console-menu">
          <p>Espace de travail</p>
          <nav aria-label="Navigation de la console">
            {liens.map((l) => (
              <Link key={l.href} href={l.href} aria-current={l.actif ? 'page' : undefined}>
                <Glyphe nom={l.icone} />
                <span>{l.titre}</span>
              </Link>
            ))}
          </nav>
        </aside>
        <main id="console-contenu" className="contenu console-contenu">
          {children}
        </main>
      </div>
    </div>
  );
}
