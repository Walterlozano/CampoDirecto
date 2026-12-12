import { createHmac, randomBytes } from 'node:crypto';

/** Las variables de .env.example que se llenan con valores aleatorios. */
export const SECRETOS = ['POSTGRES_PASSWORD', 'JWT_SECRET', 'ANON_KEY', 'SERVICE_ROLE_KEY'] as const;
export type Secretos = Record<(typeof SECRETOS)[number], string>;

const DIEZ_ANIOS = 10 * 365 * 24 * 60 * 60;

/** JWT HS256, el formato de las claves anon y service_role de Supabase. */
export function firmarJwt(datos: Record<string, unknown>, secreto: string): string {
  const parte = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const cuerpo = `${parte({ alg: 'HS256', typ: 'JWT' })}.${parte(datos)}`;
  return `${cuerpo}.${createHmac('sha256', secreto).update(cuerpo).digest('base64url')}`;
}

export function generarSecretos(ahora = Math.floor(Date.now() / 1000)): Secretos {
  const jwtSecret = randomBytes(32).toString('hex');
  const clave = (role: string) => firmarJwt({ role, iss: 'supabase', iat: ahora, exp: ahora + DIEZ_ANIOS }, jwtSecret);
  return {
    // Hexadecimal: va dentro de URLs de conexión y no necesita escaparse.
    POSTGRES_PASSWORD: randomBytes(24).toString('hex'),
    JWT_SECRET: jwtSecret,
    ANON_KEY: clave('anon'),
    SERVICE_ROLE_KEY: clave('service_role'),
  };
}

/** Llena las líneas "NOMBRE=" vacías de la plantilla; el resto queda igual. */
export function completarEnv(plantilla: string, valores: Partial<Record<string, string>>): string {
  return plantilla.replace(/^([A-Z0-9_]+)=(\r?)$/gm, (linea, nombre: string, cr: string) => {
    const valor = valores[nombre];
    return valor === undefined ? linea : `${nombre}=${valor}${cr}`;
  });
}
