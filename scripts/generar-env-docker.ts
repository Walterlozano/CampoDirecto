import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { completarEnv, generarSecretos } from './env-docker.ts';

const destino = new URL('../.env', import.meta.url);

if (existsSync(destino)) {
  console.error(
    '.env ya existe y no se sobrescribe. Para claves nuevas bórrenlo y borren también la base ' +
      '(docker compose down -v), porque la contraseña de PostgreSQL se fija al crear el volumen.',
  );
  process.exit(1);
}

const plantilla = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
writeFileSync(destino, completarEnv(plantilla, generarSecretos()), { mode: 0o600 });
console.log('.env creado con secretos aleatorios. No lo suban al repositorio.');
