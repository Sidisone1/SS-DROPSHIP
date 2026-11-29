import { traducteur } from '@ss-dropship/i18n';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { deconnecter } from '../app/actions';
import { MODULES } from '../app/modules';
import type { Personnel } from '../lib/acces';

/** Menu latéral commun : modules visibles selon les rôles ; un module branché devient un lien. */
export function CadreAdmin({
  personnel,
  actif,
  children,
}: {
  personnel: Personnel;
  actif?: string;
  children: ReactNode;
}) {
  const t = traducteur('fr');
  const visibles = MODULES.filter((m) => m.roles.some((r) => personnel.roles.includes(r)));
  return (
    <div className="admin">
      <aside className="menu">
        <Link href="/tableau-de-bord" className="marque">
          SS DROPSHIP
        </Link>
        <nav>
          {visibles.map((m) =>
            m.lien ? (
              <Link key={m.cle} href={m.lien} aria-current={m.cle === actif ? 'page' : undefined}>
                {m.titre}
              </Link>
            ) : (
              <span key={m.cle} className="module-inactif">
                {m.titre}
              </span>
            ),
          )}
        </nav>
        <p className="note-menu">
          {personnel.nom} · {personnel.roles.join(', ')}
        </p>
        <form action={deconnecter}>
          <button type="submit" className="bouton">
            {t('auth.deconnexion')}
          </button>
        </form>
      </aside>
      <main className="contenu">{children}</main>
    </div>
  );
}
