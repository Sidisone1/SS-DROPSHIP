import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculerMesuresFret } from './fret.ts';

const carton = { quantite: 2, kg: 12.5, longueurCm: 50, largeurCm: 40, hauteurCm: 30 };

test('calcule le poids total et convertit les centimètres cubes en mètres cubes', () => {
  assert.deepEqual(calculerMesuresFret(carton), { poidsTotalKg: 25, volumeTotalM3: 0.12 });
});
for (const quantite of [0, -1, 1.4, 10_001, Infinity]) {
  test(`refuse une quantité invalide : ${quantite}`, () => {
    assert.equal(calculerMesuresFret({ ...carton, quantite }), null);
  });
}
for (const largeurCm of [0, -1, NaN, Infinity, 1e120]) {
  test(`refuse une dimension invalide : ${largeurCm}`, () => {
    assert.equal(calculerMesuresFret({ ...carton, largeurCm }), null);
  });
}
test('conserve les décimales avant conversion', () => {
  assert.equal(calculerMesuresFret({ ...carton, longueurCm: 50.5 })?.volumeTotalM3, 0.1212);
});
