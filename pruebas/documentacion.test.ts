import { expect, it } from 'vitest';
import { CONTRASTES } from '../src/paginas/Documentacion.tsx';

const luz = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

it.each(CONTRASTES)('la documentación publica el contraste real: %s %s sobre %s %s', (_a, ha, _b, hb, minimo, valor) => {
  const [x = 0, y = 0] = [luz(ha), luz(hb)].sort((p, q) => q - p);
  expect((x + 0.05) / (y + 0.05)).toBeCloseTo(valor, 1);
  expect(valor).toBeGreaterThanOrEqual(minimo);
});
