import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = readFileSync(new URL('../src/estilos.css', import.meta.url), 'utf8');

const alto = css.split("html[data-contraste='alto'] {")[1]?.split('}')[0] ?? '';

function luminancia(nombre: string, bloque: string) {
  const color = new RegExp(`--color-${nombre}: #([0-9a-f]{6});`);
  const hex = (color.exec(bloque) ?? color.exec(css))?.[1];
  if (!hex) throw new Error(`Falta --color-${nombre}`);
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string, bloque = '') {
  const [x = 0, y = 0] = [luminancia(a, bloque), luminancia(b, bloque)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// WCAG 2.1: 1.4.3 (texto, 4,5:1) y 1.4.11 (componentes, 3:1).
it.each([
  ['fuerte', 'fondo', 4.5],
  ['fuerte', 'relleno', 4.5],
  ['debil', 'fondo', 4.5],
  ['debil', 'relleno', 4.5],
  ['fondo', 'marca', 4.5],
  ['fondo', 'profundo', 4.5],
  ['fondo', 'fuerte', 4.5],
  ['verde-claro', 'profundo', 4.5],
  ['marca', 'fondo', 4.5],
  ['marca', 'relleno', 4.5],
  ['marca', 'verde-claro', 4.5],
  ['profundo', 'verde-claro', 4.5],
  ['fuerte', 'ambar', 4.5],
  ['ambar-oscuro', 'ambar-claro', 4.5],
  ['debil', 'verde-claro', 4.5],
  ['debil', 'ambar-claro', 4.5],
  ['debil', 'tierra-claro', 4.5],
  ['error', 'fondo', 4.5],
  ['error', 'relleno', 4.5],
  ['trazo-fuerte', 'fondo', 3],
  ['trazo-fuerte', 'relleno', 3],
])('%s sobre %s cumple %s:1', (frente, fondo, minimo) => {
  expect(contraste(frente, fondo)).toBeGreaterThanOrEqual(minimo);
});

// Alto contraste. WCAG 2.1: 1.4.6 (texto, 7:1, nivel AAA).
it.each([
  ['fuerte', 'fondo'],
  ['debil', 'fondo'],
  ['debil', 'relleno'],
  ['debil', 'verde-claro'],
  ['debil', 'ambar-claro'],
  ['debil', 'tierra-claro'],
  ['marca', 'fondo'],
  ['marca', 'verde-claro'],
  ['profundo', 'verde-claro'],
  ['fondo', 'marca'],
  ['fondo', 'profundo'],
  ['verde-claro', 'profundo'],
  ['ambar-oscuro', 'ambar-claro'],
  ['fuerte', 'ambar'],
  ['error', 'fondo'],
])('alto contraste: %s sobre %s cumple 7:1', (frente, fondo) => {
  expect(alto).not.toBe('');
  expect(contraste(frente, fondo, alto)).toBeGreaterThanOrEqual(7);
});
