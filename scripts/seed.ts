import { FINCAS, PRODUCTOS, ZONAS } from '../src/datos/ejemplo.ts';

const t = (v: string) => `'${v.replaceAll("'", "''")}'`;
const lista = (v: string[]) => `array[${v.map(t).join(', ')}]::text[]`;
const filas = (v: string[][]) => v.map((f) => `  (${f.join(', ')})`).join(',\n');

export function generarSeed(): string {
  const cubiertas = ZONAS.flatMap((z) => (z.entrega ? [{ id: z.id, ...z.entrega }] : []));
  return `-- Generado desde src/datos/ejemplo.ts con "npm run seed:generar". No editar a mano.
begin;

insert into public.municipios (id, nombre) values
${filas(ZONAS.map((z) => [t(z.id), t(z.nombre)]))}
on conflict do nothing;

insert into public.zonas_entrega (municipio_id, costo_envio) values
${filas(cubiertas.map((z) => [t(z.id), String(z.costoEnvio)]))}
on conflict do nothing;

insert into public.ventanas_entrega (municipio_id, hora_inicio, hora_fin) values
${filas(cubiertas.flatMap((z) => z.ventanas.map((v) => [t(z.id), t(v.inicio), t(v.fin)])))}
on conflict do nothing;

insert into public.fincas (id, slug, nombre, historia, metodo_cultivo, municipio_id, estado) values
${filas(FINCAS.map((f) => [t(f.id), t(f.slug), t(f.nombre), t(f.historia), t(f.metodoCultivo), t(f.municipio.id), t(f.estado)]))}
on conflict do nothing;

insert into public.productos
  (id, slug, finca_id, nombre, descripcion, categoria, tipo_cultivo, precio, unidad, disponible, certificaciones,
   imagen_url) values
${filas(
  PRODUCTOS.map((p) => [
    t(p.id), t(p.slug), t(p.finca.id), t(p.nombre), t(p.descripcion), t(p.categoria), t(p.tipoCultivo),
    String(p.precio), t(p.unidad), String(p.disponible), lista(p.certificaciones),
    p.imagenUrl ? t(p.imagenUrl) : 'null',
  ]),
)}
on conflict do nothing;

commit;
`;
}
