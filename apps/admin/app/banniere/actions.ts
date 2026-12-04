'use server';

import { redirect } from 'next/navigation';
import { appelerApi } from '../../lib/api';
import { texte } from '../../lib/formulaire';
import { jetonAcces } from '../../lib/session';

export async function enregistrerBanniere(f: FormData) {
  const jeton = await jetonAcces();
  if (!jeton) redirect('/');
  const r = await appelerApi('/admin/contenu/banniere', {
    jeton,
    methode: 'PUT',
    corps: {
      titre: texte(f, 'titre'),
      texte: texte(f, 'texte'),
      bouton: texte(f, 'bouton'),
      destination: texte(f, 'destination'),
      visuel: texte(f, 'visuel'),
      active: f.get('active') === 'on',
    },
  });
  redirect(r.ok ? '/banniere?enregistre=1' : '/banniere?erreur=1');
}
