// Synchronise le catalogue historique et les SVG approuvés du projet.
import { cpSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const copier = (source, cible) => {
  const chemin = fileURLToPath(new URL(cible, import.meta.url));
  mkdirSync(chemin, { recursive: true });
  cpSync(fileURLToPath(new URL(source, import.meta.url)), chemin, { recursive: true });
};
copier('../../../design/icons/bogolan/png/', '../public/icones/');
copier('../../../design/icons/bogolan-moderne/', '../public/icones/bogolan-moderne/');
