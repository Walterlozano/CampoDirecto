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

    responder([{ id: '1', tipo_cultivo: 'organico', imagen_url: null, disponible: '12.50' }]);
    expect((await repo().productos())[0]).toMatchObject({ tipoCultivo: 'organico', imagenUrl: null, disponible: 12.5 });
  });

  it('propaga los errores', async () => {
    responder({ message: 'sin permiso', code: '42501' }, 401);
    await expect(repo().fincas()).rejects.toMatchObject({ code: '42501' });
  });
});
