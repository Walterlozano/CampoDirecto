import { writeFileSync } from 'node:fs';
import { generarSeed } from './seed.ts';

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), generarSeed());
console.log('supabase/seed.sql actualizado');
