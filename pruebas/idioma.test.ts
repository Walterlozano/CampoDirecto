import { describe, expect, it } from 'vitest';
import { elegirIdioma, TEXTOS, traducir, traducirPlural, type Clave } from '../src/dominio/idioma.ts';

const marcas = (texto: string) => [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('localización', () => {
  it('cada texto existe en los dos idiomas, sin vacíos y con las mismas marcas', () => {
    expect(Object.keys(TEXTOS.en).sort()).toEqual(Object.keys(TEXTOS.es).sort());
    for (const clave of Object.keys(TEXTOS.es) as Clave[]) {
      expect(TEXTOS.en[clave].trim(), clave).not.toBe('');
      expect(marcas(TEXTOS.en[clave]), clave).toEqual(marcas(TEXTOS.es[clave]));
    }
  });

  it('reemplaza los valores y elige singular o plural', () => {
    expect(traducir('en', 'producto.agregarA', { nombre: 'Tomate' })).toBe('Add Tomate to cart');
    expect(traducirPlural('es', 'general.productos', 1)).toBe('1 producto');
    expect(traducirPlural('en', 'general.productos', 3)).toBe('3 products');
    expect(traducirPlural('en', 'mapa.fincas', 0)).toBe('0 farms');
  });

  it('respeta lo guardado, si no el idioma del navegador, y si no español', () => {
    expect(elegirIdioma('en', ['es-CO'])).toBe('en');
    expect(elegirIdioma(null, ['fr-FR', 'en-US'])).toBe('en');
    expect(elegirIdioma(null, ['es-CO', 'en-US'])).toBe('es');
    expect(elegirIdioma('de', ['de-DE'])).toBe('es');
    expect(elegirIdioma(null, [])).toBe('es');
  });
});
