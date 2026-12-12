import { expect, it } from 'vitest';
import { iniciales, leerPreferencias } from '../src/dominio/accesibilidad.ts';

const sistema = { contraste: false, movimiento: true };

it('sin nada guardado, parte de lo que pide el sistema', () => {
  expect(leerPreferencias(null, sistema)).toEqual(iniciales(sistema));
  expect(iniciales(sistema)).toMatchObject({ texto: 'normal', contraste: false, movimiento: true });
});

it('lo que eligió la persona manda sobre el sistema', () => {
  const guardado = { texto: 'grande', contraste: true, espaciado: true, enlaces: true, movimiento: false };
  expect(leerPreferencias(JSON.stringify(guardado), sistema)).toEqual(guardado);
});

it.each(['{{', '3', '[]', '{"texto":"enorme","contraste":"si"}'])('descarta datos dañados: %s', (dato) => {
  expect(leerPreferencias(dato, sistema)).toEqual(iniciales(sistema));
});
