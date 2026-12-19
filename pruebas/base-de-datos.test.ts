import { PGlite } from '@electric-sql/pglite';
import { createClient } from '@supabase/supabase-js';
import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generarSeed } from '../scripts/seed.ts';
import { crearRepositorioSupabase } from '../src/datos/repositorio-supabase.ts';

const carpeta = new URL('../supabase/', import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, carpeta), 'utf8');

describe('migraciones, seed y RLS', () => {
  let bd: PGlite;

  beforeAll(async () => {
    bd = await PGlite.create();
    // Imita lo que Supabase ya trae: roles, esquema auth y permisos amplios por defecto.
    await bd.exec(`
      create role anon; create role authenticated;
      grant usage on schema public to anon, authenticated;
      alter default privileges in schema public grant all on tables to anon, authenticated;
      create schema auth;
      grant usage on schema auth to anon, authenticated;
      create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    `);
    for (const m of readdirSync(new URL('migrations/', carpeta)).sort()) await bd.exec(leer(`migrations/${m}`));
    await bd.exec(leer('seed.sql'));
    await bd.exec(leer('seed.sql')); // debe poder repetirse
    // Estas se ejecutan a mano en el SQL Editor: repetirlas no debe fallar.
    for (const m of ['20261214000000_panel_productor', '20261214010000_metricas']) await bd.exec(leer(`migrations/${m}.sql`));
  }, 60_000);

  afterAll(() => bd.close());

  const como = async <T>(rol: string, sql: string, uid = '') => {
    await bd.exec(`select set_config('app.uid', '${uid}', false); set role ${rol}`);
    try {
      return (await bd.query<T>(sql)).rows;
    } finally {
      await bd.exec('reset role');
    }
  };
  const slugs = async (rol: string, tabla: string) =>
    (await como<{ slug: string }>(rol, `select slug from public.${tabla}`)).map((f) => f.slug);

  it('seed.sql está al día con los datos de ejemplo', () => {
    expect(leer('seed.sql').replaceAll('\r\n', '\n')).toBe(generarSeed());
  });

  it('el público solo ve fincas validadas y sus productos', async () => {
    expect(await slugs('postgres', 'fincas')).toContain('finca-san-isidro');
    for (const rol of ['anon', 'authenticated']) {
      expect(await slugs(rol, 'fincas')).not.toContain('finca-san-isidro');
      const productos = await slugs(rol, 'productos');
      expect(productos).toHaveLength(14);
      expect(productos).not.toContain('espinaca');
    }
  });

  it('oculta productos pausados y zonas inactivas con sus horarios', async () => {
    await bd.exec(`
      update public.productos set estado = 'pausado' where slug = 'yuca';
      update public.zonas_entrega set activa = false where municipio_id = 'trujillo';
    `);
    expect(await slugs('anon', 'productos')).not.toContain('yuca');
    expect(await como('anon', `select 1 from public.zonas_entrega where municipio_id = 'trujillo'`)).toEqual([]);
    expect(await como('anon', `select 1 from public.ventanas_entrega where municipio_id = 'trujillo'`)).toEqual([]);
  });

  it.each(['municipios', 'zonas_entrega', 'ventanas_entrega', 'fincas', 'productos'])(
    'nadie escribe en %s con la clave pública',
    async (tabla) => {
      for (const rol of ['anon', 'authenticated']) {
        await expect(como(rol, `delete from public.${tabla}`)).rejects.toThrow(/permission denied/);
        await expect(como(rol, `insert into public.${tabla} default values`)).rejects.toThrow(/permission denied/);
      }
    },
  );

  it('rechaza precios e inventario inválidos', async () => {
    await expect(bd.exec('update public.productos set precio = 0')).rejects.toThrow(/check/);
    await expect(bd.exec('update public.productos set disponible = -1')).rejects.toThrow(/check/);
  });

  describe('cuentas', () => {
    const ana = '00000000-0000-4000-8000-0000000000a1';
    const beto = '00000000-0000-4000-8000-0000000000b2';
    const registrar = (id: string, datos: object) =>
      bd.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [id, 'x@ejemplo.com', datos]);
    const de = <T>(uid: string, sql: string) => como<T>('authenticated', sql, uid);

    beforeAll(async () => {
      await registrar(ana, { nombre: 'Ana', rol: 'administrador' });
      await registrar(beto, { nombre: 'Beto', rol: 'productor', finca: 'Finca Ñandú Café', municipio: 'tulua' });
    });

    it('nadie se registra como administrador', async () => {
      expect(await de(ana, 'select nombre, rol from public.perfiles')).toEqual([{ nombre: 'Ana', rol: 'comprador' }]);
    });

    it('nadie cambia su rol ni el perfil de otra persona', async () => {
      await expect(de(ana, `update public.perfiles set rol = 'administrador'`)).rejects.toThrow(/permission denied/);
      await de(ana, `update public.perfiles set nombre = 'Ana M.'`);
      expect(await como('postgres', 'select nombre from public.perfiles order by nombre')).toEqual([
        { nombre: 'Ana M.' },
        { nombre: 'Beto' },
      ]);
    });

    it('la finca nueva queda pendiente y solo la ve su dueño', async () => {
      const consulta = `select slug, estado from public.fincas where nombre = 'Finca Ñandú Café'`;
      expect(await de(beto, consulta)).toEqual([{ slug: 'finca-nandu-cafe-000000000000', estado: 'pendiente' }]);
      expect(await de(ana, consulta)).toEqual([]);
      expect(await como('anon', consulta)).toEqual([]);
      expect(await de(ana, 'select * from public.fincas_propietarios')).toEqual([]);
      await expect(de(beto, `update public.fincas set estado = 'validada'`)).rejects.toThrow(/permission denied/);
    });

    it('las direcciones son privadas', async () => {
      const mias = 'select direccion from public.direcciones';
      await de(ana, `insert into public.direcciones (direccion, municipio_id) values ('Calle 1 # 2-3', 'tulua')`);
      expect(await de(ana, mias)).toHaveLength(1);
      expect(await de(beto, mias)).toEqual([]);
      await de(beto, 'delete from public.direcciones');
      expect(await de(ana, mias)).toHaveLength(1);
      await expect(
        de(beto, `insert into public.direcciones (usuario_id, direccion, municipio_id) values ('${ana}', 'Calle 9', 'tulua')`),
      ).rejects.toThrow(/permission denied/);
    });

    it.each(['perfiles', 'direcciones', 'fincas_propietarios'])('el público no lee %s', async (tabla) => {
      await expect(como('anon', `select * from public.${tabla}`)).rejects.toThrow(/permission denied/);
    });

    it('rechaza un productor sin finca o con municipio inventado', async () => {
      const id = '00000000-0000-4000-8000-0000000000c3';
      await expect(registrar(id, { nombre: 'Xi', rol: 'productor' })).rejects.toThrow(/finca/);
      await expect(
        registrar(id, { nombre: 'Xi', rol: 'productor', finca: 'Finca X', municipio: 'nada' }),
      ).rejects.toThrow(/foreign key/);
    });

    describe('pedidos', () => {
      const carla = '00000000-0000-4000-8000-0000000000c1';
      const dani = '00000000-0000-4000-8000-0000000000d4';
      const producto = (n: number) => `00000002-0000-4000-8000-${String(n).padStart(12, '0')}`;
      const [tomate, cebolla, habichuela, espinaca] = [producto(1), producto(2), producto(10), producto(15)];
      const manana = `((now() at time zone interval '-05:00')::date + 1)`;
      let suDireccion = '';
      let direccionDeDani = '';

      const pedir = (
        uid: string,
        lineas: unknown,
        { direccion = suDireccion, fecha = manana, hora = '08:00' }: { direccion?: string; fecha?: string; hora?: string } = {},
      ) =>
        de<{ creado_id: string; creado_numero: number }>(
          uid,
          `select * from public.crear_pedidos('${direccion}', ${fecha}, '${hora}', '${JSON.stringify(lineas)}'::jsonb)`,
        );
      const disponible = async (id: string) =>
        Number((await como<{ d: string }>('postgres', `select disponible d from public.productos where id = '${id}'`))[0]?.d);
      const totalPedidos = async () =>
        (await como<{ n: number }>('postgres', 'select count(*)::int n from public.pedidos'))[0]?.n;

      beforeAll(async () => {
        await registrar(carla, { nombre: 'Carla' });
        await registrar(dani, { nombre: 'Dani' });
        const nueva = async (uid: string) =>
          (
            await de<{ id: string }>(
              uid,
              `insert into public.direcciones (direccion, indicaciones, municipio_id)
               values ('Calle 5 # 6-7', 'Portón verde', 'tulua') returning id`,
            )
          )[0]?.id ?? '';
        suDireccion = await nueva(carla);
        direccionDeDani = await nueva(dani);
      });

      it('crea un pedido por finca con los precios del servidor y descuenta el inventario', async () => {
        const [antesTomate, antesCebolla] = [await disponible(tomate), await disponible(cebolla)];
        const creados = await pedir(carla, [
          { producto_id: tomate, cantidad: 2 },
          { producto_id: cebolla, cantidad: 3 },
        ]);
        expect(creados).toHaveLength(2);
        expect(
          await de(
            carla,
            `select finca_nombre, estado, subtotal, costo_envio, direccion, indicaciones, hora_inicio::text, hora_fin::text
             from public.pedidos order by finca_nombre`,
          ),
        ).toEqual([
          {
            finca_nombre: 'Finca El Mirador', estado: 'recibido', subtotal: 7500, costo_envio: 4000,
            direccion: 'Calle 5 # 6-7', indicaciones: 'Portón verde', hora_inicio: '08:00:00', hora_fin: '10:00:00',
          },
          {
            finca_nombre: 'Finca La Esperanza', estado: 'recibido', subtotal: 6400, costo_envio: 4000,
            direccion: 'Calle 5 # 6-7', indicaciones: 'Portón verde', hora_inicio: '08:00:00', hora_fin: '10:00:00',
          },
        ]);
        expect(await de(carla, 'select nombre, precio, cantidad from public.pedido_lineas order by nombre')).toEqual([
          { nombre: 'Cebolla larga', precio: 2500, cantidad: 3 },
          { nombre: 'Tomate chonto', precio: 3200, cantidad: 2 },
        ]);
        expect(await disponible(tomate)).toBe(antesTomate - 2);
        expect(await disponible(cebolla)).toBe(antesCebolla - 3);
      });

      it('cada quien ve solo sus pedidos y nadie los escribe directamente', async () => {
        expect(await de(dani, 'select * from public.pedidos')).toEqual([]);
        expect(await de(dani, 'select * from public.pedido_lineas')).toEqual([]);
        for (const tabla of ['pedidos', 'pedido_lineas'])
          await expect(como('anon', `select * from public.${tabla}`)).rejects.toThrow(/permission denied/);
        await expect(como('anon', `select public.cancelar_pedido('${tomate}')`)).rejects.toThrow(/permission denied/);
        await expect(de(carla, `update public.pedidos set estado = 'entregado'`)).rejects.toThrow(/permission denied/);
        await expect(de(carla, 'delete from public.pedido_lineas')).rejects.toThrow(/permission denied/);
        await expect(
          de(carla, `insert into public.pedido_lineas (pedido_id, producto_id, nombre, unidad, precio, cantidad)
                     select id, '${tomate}', 'x', 'kg', 1, 1 from public.pedidos limit 1`),
        ).rejects.toThrow(/permission denied/);
      });

      it.each([
        ['una dirección ajena', () => pedir(carla, [{ producto_id: tomate, cantidad: 1 }], { direccion: direccionDeDani }), /tus direcciones/],
        ['una fecha de hoy', () => pedir(carla, [{ producto_id: tomate, cantidad: 1 }], { fecha: `(${manana} - 1)` }), /mañana/],
        ['una fecha lejana', () => pedir(carla, [{ producto_id: tomate, cantidad: 1 }], { fecha: `(${manana} + 7)` }), /mañana/],
        ['un horario que no existe', () => pedir(carla, [{ producto_id: tomate, cantidad: 1 }], { hora: '09:00' }), /horarios/],
        ['un carrito vacío', () => pedir(carla, []), /vacío/],
        ['cantidades con decimales', () => pedir(carla, [{ producto_id: tomate, cantidad: 1.5 }]), /cantidades/],
        ['cantidades como texto', () => pedir(carla, [{ producto_id: tomate, cantidad: '2' }]), /cantidades/],
        ['productos repetidos', () => pedir(carla, [{ producto_id: tomate, cantidad: 1 }, { producto_id: tomate, cantidad: 1 }]), /repetidos/],
        ['más de lo disponible', () => pedir(carla, [{ producto_id: cebolla, cantidad: 999 }]), /Solo quedan \d+ kg de Cebolla larga/],
        ['un producto agotado', () => pedir(carla, [{ producto_id: habichuela, cantidad: 1 }]), /Habichuela se agotó/],
        ['un producto de una finca sin validar', () => pedir(carla, [{ producto_id: espinaca, cantidad: 1 }]), /ya no están disponibles/],
        ['una cuenta de productor', () => pedir(beto, [{ producto_id: tomate, cantidad: 1 }]), /comprador/],
      ])('rechaza %s sin dejar nada a medias', async (_caso, intento, mensaje) => {
        const [antes, antesTomate] = [await totalPedidos(), await disponible(tomate)];
        await expect(intento()).rejects.toThrow(mensaje);
        expect(await totalPedidos()).toBe(antes);
        expect(await disponible(tomate)).toBe(antesTomate);
      });

      it('si una línea falla no se crea ningún pedido', async () => {
        const [antes, antesTomate] = [await totalPedidos(), await disponible(tomate)];
        await expect(
          pedir(carla, [
            { producto_id: tomate, cantidad: 1 },
            { producto_id: cebolla, cantidad: 999 },
          ]),
        ).rejects.toThrow(/Solo quedan/);
        expect(await totalPedidos()).toBe(antes);
        expect(await disponible(tomate)).toBe(antesTomate);
      });

      it('el comprador cancela antes de que se prepare y el inventario vuelve', async () => {
        const [creado] = await pedir(carla, [{ producto_id: tomate, cantidad: 4 }]);
        const id = creado?.creado_id ?? '';
        const antes = await disponible(tomate);
        await expect(de(dani, `select public.cancelar_pedido('${id}')`)).rejects.toThrow(/No encontramos/);
        await de(carla, `select public.cancelar_pedido('${id}')`);
        expect(await de(carla, `select estado from public.pedidos where id = '${id}'`)).toEqual([{ estado: 'cancelado' }]);
        expect(await disponible(tomate)).toBe(antes + 4);
        await expect(de(carla, `select public.cancelar_pedido('${id}')`)).rejects.toThrow(/ya no se puede cancelar/);
        expect(await disponible(tomate)).toBe(antes + 4);
      });

      it('no se cancela un pedido en preparación, y un rechazo siempre lleva motivo', async () => {
        const [creado] = await pedir(carla, [{ producto_id: tomate, cantidad: 1 }]);
        const id = creado?.creado_id ?? '';
        await como('postgres', `update public.pedidos set estado = 'preparando' where id = '${id}'`);
        await expect(de(carla, `select public.cancelar_pedido('${id}')`)).rejects.toThrow(/ya no se puede cancelar/);
        await expect(
          como('postgres', `update public.pedidos set estado = 'rechazado' where id = '${id}'`),
        ).rejects.toThrow(/check/);
      });

      describe('panel del productor', () => {
        const eli = '00000000-0000-4000-8000-0000000000e5';
        const esperanza = '00000001-0000-4000-8000-000000000001';
        const estado = async (id: string) =>
          (await como<{ estado: string; conductor: string | null }>('postgres', `select estado, conductor from public.pedidos where id = '${id}'`))[0];
        const nuevoPedido = async (cantidad = 1) => (await pedir(carla, [{ producto_id: tomate, cantidad }]))[0]?.creado_id ?? '';
        const avanzar = (uid: string, id: string, conductor = 'null') =>
          de<{ e: string }>(uid, `select public.avanzar_pedido('${id}', ${conductor}) e`);
        const guardar = (uid: string, id: string, nombre: string, extra = `'verduras', 'organico', 2000, 'kg', 10, true`) =>
          de<{ id: string }>(uid, `select public.guardar_producto(${id}, '${nombre}', '', ${extra}) id`);

        beforeAll(async () => {
          // Eli es productora de la finca validada La Esperanza (el registro crea otra pendiente, que se descarta).
          await registrar(eli, { nombre: 'Eli', rol: 'productor', finca: 'Finca de paso', municipio: 'tulua' });
          await como('postgres', `update public.fincas_propietarios set finca_id = '${esperanza}' where usuario_id = '${eli}'`);
        });

        it('avanza el pedido de su finca paso a paso y anota quién entrega', async () => {
          const id = await nuevoPedido();
          expect(await avanzar(eli, id)).toEqual([{ e: 'preparando' }]);
          expect(await avanzar(eli, id, `'  Don Jairo  '`)).toEqual([{ e: 'en_camino' }]);
          expect(await estado(id)).toEqual({ estado: 'en_camino', conductor: 'Don Jairo' });
          expect(await avanzar(eli, id, `'Otra persona'`)).toEqual([{ e: 'entregado' }]);
          expect(await estado(id)).toEqual({ estado: 'entregado', conductor: 'Don Jairo' });
          await expect(avanzar(eli, id)).rejects.toThrow(/ya terminó/);
        });

        it('nadie más mueve el pedido: ni otro productor, ni el comprador, ni el público', async () => {
          const id = await nuevoPedido();
          await expect(avanzar(beto, id)).rejects.toThrow(/No encontramos/);
          await expect(avanzar(carla, id)).rejects.toThrow(/No encontramos/);
          await expect(de(beto, `select public.rechazar_pedido('${id}', 'No puedo')`)).rejects.toThrow(/No encontramos/);
          await expect(como('anon', `select public.avanzar_pedido('${id}')`)).rejects.toThrow(/permission denied/);
          await expect(de(eli, `update public.pedidos set estado = 'entregado'`)).rejects.toThrow(/permission denied/);
          expect(await estado(id)).toMatchObject({ estado: 'recibido' });
          expect(await de(eli, `select 1 from public.pedidos where id = '${id}'`)).toHaveLength(1);
        });

        it('rechaza con motivo, devuelve el inventario y no después de salir de la finca', async () => {
          const id = await nuevoPedido(3);
          const antes = await disponible(tomate);
          await expect(de(eli, `select public.rechazar_pedido('${id}', '  ')`)).rejects.toThrow(/motivo/);
          await avanzar(eli, id);
          await de(eli, `select public.rechazar_pedido('${id}', ' Se dañó la cosecha ')`);
          expect(await de(carla, `select estado, motivo_rechazo from public.pedidos where id = '${id}'`)).toEqual([
            { estado: 'rechazado', motivo_rechazo: 'Se dañó la cosecha' },
          ]);
          expect(await disponible(tomate)).toBe(antes + 3);

          const enCamino = await nuevoPedido();
          await avanzar(eli, enCamino);
          await avanzar(eli, enCamino);
          await expect(de(eli, `select public.rechazar_pedido('${enCamino}', 'Tarde')`)).rejects.toThrow(/ya no se puede rechazar/);
        });

        it('crea, edita y pausa productos solo de su finca validada', async () => {
          const [creado] = await guardar(eli, 'null', 'Ñame espino');
          const id = creado?.id ?? '';
          expect(await como('postgres', `select slug, finca_id, estado from public.productos where id = '${id}'`)).toEqual([
            { slug: expect.stringMatching(/^name-espino-[0-9a-f]{8}$/), finca_id: esperanza, estado: 'publicado' },
          ]);
          await guardar(eli, `'${id}'`, 'Ñame espino', `'tuberculos', 'tradicional', 2600, 'kg', 5, false`);
          const visible = `select 1 from public.productos where id = '${id}'`;
          expect(await como('anon', visible)).toEqual([]);
          expect(await de(carla, visible)).toEqual([]);
          expect(await de(eli, visible)).toHaveLength(1);

          await expect(guardar(beto, 'null', 'Café')).rejects.toThrow(/validada/);
          await expect(guardar(carla, 'null', 'Café')).rejects.toThrow(/validada/);
          await expect(guardar(eli, `'${tomate}'`.replace(tomate, cebolla), 'Robada')).rejects.toThrow(/No encontramos/);
          await expect(de(eli, `update public.productos set precio = 1 where id = '${id}'`)).rejects.toThrow(/permission denied/);
        });

        it.each([
          ['un nombre vacío', `'verduras', 'organico', 2000, 'kg', 1, true`, ' ', /nombre/],
          ['una categoría inventada', `'flores', 'organico', 2000, 'kg', 1, true`, 'Rosa', /categoría/],
          ['una unidad inventada', `'verduras', 'organico', 2000, 'bulto', 1, true`, 'Papa', /unidad/],
          ['un precio muy bajo', `'verduras', 'organico', 50, 'kg', 1, true`, 'Papa', /precio/],
          ['inventario con decimales', `'verduras', 'organico', 2000, 'kg', 1.5, true`, 'Papa', /entero/],
          ['inventario negativo', `'verduras', 'organico', 2000, 'kg', -1, true`, 'Papa', /entero/],
        ])('guardar_producto rechaza %s', async (_caso, extra, nombre, mensaje) => {
          await expect(guardar(eli, 'null', nombre, extra)).rejects.toThrow(mensaje);
        });
      });

      describe('administración de fincas', () => {
        const fincaDe = async (uid: string) =>
          (await como<{ id: string; estado: string }>(
            'postgres',
            `select f.id, f.estado from public.fincas f join public.fincas_propietarios p on p.finca_id = f.id where p.usuario_id = '${uid}'`,
          ))[0] ?? { id: '', estado: '' };

        beforeAll(async () => {
          // El rol de administrador solo se da desde la base de datos.
          await como('postgres', `update public.perfiles set rol = 'administrador' where id = '${ana}'`);
        });

        it('lista todas las fincas con su productor, las pendientes primero', async () => {
          const filas = await de<{ nombre: string; estado: string; productor: string | null; productos: number }>(
            ana,
            'select nombre, estado, productor, productos from public.fincas_por_revisar()',
          );
          expect(filas[0]).toMatchObject({ estado: 'pendiente' });
          expect(filas).toContainEqual(expect.objectContaining({ nombre: 'Finca Ñandú Café', estado: 'pendiente', productor: 'Beto' }));
          expect(filas.length).toBe((await como('postgres', 'select 1 from public.fincas')).length);
        });

        it('valida la finca: sus productos entran al catálogo y ya puede vender', async () => {
          const { id } = await fincaDe(beto);
          await de(ana, `select public.revisar_finca('${id}', 'validada')`);
          expect(await fincaDe(beto)).toMatchObject({ estado: 'validada' });
          expect(await como('anon', `select nombre from public.fincas where id = '${id}'`)).toEqual([{ nombre: 'Finca Ñandú Café' }]);
          const [creado] = await de<{ id: string }>(
            beto,
            `select public.guardar_producto(null, 'Café pergamino', '', 'frutas', 'tradicional', 18000, 'libra', 20, true) id`,
          );
          expect(await como('anon', `select 1 from public.productos where id = '${creado?.id}'`)).toHaveLength(1);

          await de(ana, `select public.revisar_finca('${id}', 'rechazada')`);
          expect(await como('anon', `select 1 from public.productos where id = '${creado?.id}'`)).toEqual([]);
          expect(await como('anon', `select 1 from public.fincas where id = '${id}'`)).toEqual([]);
        });

        it('solo un administrador revisa fincas', async () => {
          const { id } = await fincaDe(beto);
          for (const uid of [beto, carla])
            for (const sql of ['select * from public.fincas_por_revisar()', `select public.revisar_finca('${id}', 'validada')`])
              await expect(de(uid, sql)).rejects.toThrow(/Solo un administrador/);
          await expect(como('anon', 'select * from public.fincas_por_revisar()')).rejects.toThrow(/permission denied/);
          await expect(de(beto, `update public.fincas set estado = 'validada'`)).rejects.toThrow(/permission denied/);
          expect(await fincaDe(beto)).toMatchObject({ estado: 'rechazada' });
        });

        it('las métricas solo las ve un administrador y coinciden con los datos', async () => {
          const [{ m } = { m: {} }] = await de<{ m: Record<string, unknown> }>(ana, 'select public.metricas_plataforma() m');
          const [real] = await como<Record<string, unknown>>(
            'postgres',
            `select (select count(*) from public.pedidos)::int as pedidos,
              (select count(distinct comprador_id) from public.pedidos)::int as compradores_con_pedido,
              (select coalesce(sum(subtotal), 0) from public.pedidos where estado = 'entregado')::int as ventas_entregadas,
              (select count(*) from public.perfiles where rol = 'productor')::int as productores`,
          );
          expect(m).toMatchObject(real ?? {});
          expect(Number(m.pedidos)).toBeGreaterThan(0);
          expect(m.por_estado).toMatchObject({ entregado: expect.any(Number) });
          for (const uid of [beto, carla])
            await expect(de(uid, 'select public.metricas_plataforma()')).rejects.toThrow(/Solo un administrador/);
          await expect(como('anon', 'select public.metricas_plataforma()')).rejects.toThrow(/permission denied/);
        });

        it('revisar_finca rechaza estados inventados y fincas que no existen', async () => {
          const { id } = await fincaDe(beto);
          await expect(de(ana, `select public.revisar_finca('${id}', 'pendiente')`)).rejects.toThrow(/validada o rechazada/);
          await expect(de(ana, `select public.revisar_finca(gen_random_uuid(), 'validada')`)).rejects.toThrow(/No encontramos/);
        });
      });
    });
  });
});

describe('repositorio de Supabase', () => {
  const original = globalThis.fetch;
  afterAll(() => {
    globalThis.fetch = original;
  });
  const responder = (datos: unknown, estado = 200) => {
    globalThis.fetch = async () => Response.json(datos, { status: estado });
  };
  const repo = () => crearRepositorioSupabase(createClient('https://ejemplo.supabase.co', 'clave'));

  it('traduce las filas al modelo de la app', async () => {
    const ventanas = [
      { hora_inicio: '14:00:00', hora_fin: '16:00:00' },
      { hora_inicio: '08:00:00', hora_fin: '10:00:00' },
    ];
    responder([
      { id: 'tulua', nombre: 'Tuluá', zona: { costo_envio: 4000, ventanas } },
      { id: 'cali', nombre: 'Cali', zona: null },
    ]);
    const orden = [
      { inicio: '08:00', fin: '10:00' },
      { inicio: '14:00', fin: '16:00' },
    ];
    expect(await repo().zonas()).toEqual([
      { id: 'tulua', nombre: 'Tuluá', entrega: { costoEnvio: 4000, ventanas: orden } },
      { id: 'cali', nombre: 'Cali', entrega: null },
    ]);

    const finca = { id: 'f1', slug: 'finca', nombre: 'Finca', municipio: { id: 'tulua', nombre: 'Tuluá' } };
    responder([
      { id: '1', tipo_cultivo: 'organico', imagen_url: null, disponible: '12.50', estado: 'publicado', finca: { ...finca, estado: 'validada' } },
    ]);
    const [producto] = await repo().productos();
    expect(producto).toMatchObject({ tipoCultivo: 'organico', imagenUrl: null, disponible: 12.5, finca });
    // Los estados solo sirven para filtrar: no llegan al modelo de la app.
    expect(producto).not.toHaveProperty('estado');
    expect(producto?.finca).not.toHaveProperty('estado');
  });

  it('propaga los errores', async () => {
    responder({ message: 'sin permiso', code: '42501' }, 401);
    await expect(repo().fincas()).rejects.toMatchObject({ code: '42501' });
  });
});
