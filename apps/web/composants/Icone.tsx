/** SVG de la collection C approuvée, copié dans public/icones au build. */
export function Icone({ nom, libelle, taille = 48 }: { nom: string; libelle: string; taille?: number }) {
  // biome-ignore lint/performance/noImgElement: SVG statiques déjà optimisés.
  return <img src={`/icones/bogolan-moderne/${nom}.svg`} alt={libelle} width={taille} height={taille} loading="lazy" />;
}
