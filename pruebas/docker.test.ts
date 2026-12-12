import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SECRETOS, completarEnv, generarSecretos } from '../scripts/env-docker.ts';

const leer = (ruta: string) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const compose = leer('compose.yaml');
const ejemplo = leer('.env.example');
const declaradas = (env: string) => new Set([...env.matchAll(/^([A-Z0-9_]+)=/gm)].map((m) => m[1]));

const leerJwt = (jwt: string, secreto: string) => {
  const [cabecera = '', datos = '', firma = ''] = jwt.split('.');
  expect(createHmac('sha256', secreto).update(`${cabecera}.${datos}`).digest('base64url')).toBe(firma);
  return JSON.parse(Buffer.from(datos, 'base64url').toString()) as { role: string; exp: number; iat: number };
};

describe('configuración de Docker', () => {
  it('genera claves anon y service_role firmadas con JWT_SECRET', () => {
    const s = generarSecretos(1_800_000_000);
    expect(s.JWT_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(s.POSTGRES_PASSWORD).toMatch(/^[0-9a-f]{48}$/);
    expect(leerJwt(s.ANON_KEY, s.JWT_SECRET)).toMatchObject({ role: 'anon', iat: 1_800_000_000 });
    expect(leerJwt(s.SERVICE_ROLE_KEY, s.JWT_SECRET).role).toBe('service_role');
    expect(leerJwt(s.ANON_KEY, s.JWT_SECRET).exp).toBeGreaterThan(1_800_000_000);
    expect(generarSecretos().JWT_SECRET).not.toBe(generarSecretos().JWT_SECRET);
  });

  it('.env.example no trae secretos y el generador los llena todos', () => {
    for (const nombre of SECRETOS) expect(ejemplo).toMatch(new RegExp(`^${nombre}=$`, 'm'));
    const env = completarEnv(ejemplo, generarSecretos());
    for (const nombre of SECRETOS) expect(env).toMatch(new RegExp(`^${nombre}=.{32,}$`, 'm'));
    // Lo demás queda igual, incluidos los valores vacíos que no son secretos.
    expect(env).toMatch(/^SMTP_USER=$/m);
    expect(env).toContain('SITE_URL=http://localhost:8080\n');
  });

  it('toda variable obligatoria de compose.yaml está en .env.example', () => {
    const usadas = [...compose.matchAll(/\$\{([A-Z0-9_]+)(:?[?-])?/g)].filter((m) => m[2] !== ':-').map((m) => m[1]);
    const faltan = usadas.filter((v) => !declaradas(ejemplo).has(v));
    expect(faltan).toEqual([]);
  });

  it('el frontend solo recibe valores públicos', () => {
    const frontend = compose.slice(compose.indexOf('  frontend:'), compose.indexOf('\n  api:'));
    expect(frontend).toContain('VITE_SUPABASE_PUBLISHABLE_KEY: ${ANON_KEY');
    expect(frontend).not.toMatch(/SERVICE_ROLE_KEY|JWT_SECRET|POSTGRES_PASSWORD/);
    expect(leer('Dockerfile')).not.toMatch(/SERVICE_ROLE_KEY|JWT_SECRET|POSTGRES_PASSWORD/);
  });

  it('.dockerignore deja fuera .env y node_modules', () => {
    const ignorar = leer('.dockerignore');
    expect(ignorar).toMatch(/^\*$/m);
    for (const regla of ['**/.env', '**/.env.*', '**/node_modules']) expect(ignorar).toContain(regla);
  });
});
