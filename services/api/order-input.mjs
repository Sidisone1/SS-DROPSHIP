export function validateOrderInput(x) {
  if (!x || typeof x.url !== 'string' || x.url.length > 2048 || !Number.isSafeInteger(x.quantity) || x.quantity < 1)
    throw Error('Commande invalide');
  const u = new URL(x.url);
  if (u.protocol !== 'https:' || u.username || u.password) throw Error('Lien invalide');
  return { url: u.href, quantity: x.quantity };
}
