import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { crearServicios } from '../src/datos/servicios-supabase.ts';
import { ErrorCuenta } from '../src/dominio/cuentas.ts';
import { fetchVigilado } from '../src/observabilidad/api.ts';
import { comprobarDisponibilidad } from '../src/observabilidad/disponibilidad.ts';
import {
  describirError,
  limpiar,
  limpiarTexto,
  nombreConsulta,
  recientes,
  registrar,
  vaciarRegistro,
} from '../src/observabilidad/registro.ts';

const ID = '3f2b8c1e-9a4d-4e7f-8b21-5c6d7e8f9a0b';

beforeEach(() => {
  vaciarRegistro();
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('registro sin datos sensibles', () => {
  it('oculta las claves sensibles a cualquier profundidad', () => {
    expect(
      limpiar({ correo: 'ana@correo.com', perfil: { telefono: '3001234567', rol: 'comprador' }, cantidad: 2, contrasena: 'x' }),
    ).toEqual({ correo: '[oculto]', perfil: { telefono: '[oculto]', rol: 'comprador' }, cantidad: 2, contrasena: '[oculto]' });
  });

  it('limpia correos, tokens, claves e ids dentro de los textos', () => {
    const texto = `Usuario ana.p@correo.co con eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.firma y sb_publishable_abc123 pidió ${ID}`;
    expect(limpiarTexto(texto)).toBe('Usuario [correo] con [token] y [clave] pidió [id]');
  });

  it('recorta textos largos (límite) y no se cuelga con objetos muy anidados', () => {
    expect(limpiarTexto('a'.repeat(301))).toHaveLength(301); // 300 + "…"
    expect(limpiarTexto('a'.repeat(300))).toHaveLength(300);
    const profundo = { a: { b: { c: { d: { e: { f: 1 } } } } } };
    expect(JSON.stringify(limpiar(profundo))).toContain('[…]');
  });

  it('guarda solo los últimos 50 eventos, del más reciente al más antiguo', () => {
    for (let i = 0; i < 55; i++) registrar('info', `evento_${i}`);
    expect(recientes()).toHaveLength(50);
    expect(recientes()[0]?.evento).toBe('evento_54');
    expect(recientes().at(-1)?.evento).toBe('evento_5');
  });

  it('escribe una línea JSON por evento con nivel y versión', () => {
    registrar('error', 'prueba', { correo: 'ana@correo.com' });
    const linea = JSON.parse(vi.mocked(console.error).mock.calls[0]?.[0] as string) as Record<string, unknown>;
    expect(linea).toMatchObject({ nivel: 'error', evento: 'prueba', version: 'local', correo: '[oculto]' });
  });

  it('describe un error con su código y su causa', () => {
    const error = new ErrorCuenta('No pudimos completar la acción.', {
      cause: { code: 'PGRST205', message: `Could not find the table 'public.pedidos' (${ID})` },
    });
    expect(describirError(error)).toEqual({
      tipo: 'Error',
      mensaje: 'No pudimos completar la acción.',
      causa: { tipo: 'Error', mensaje: "Could not find the table 'public.pedidos' ([id])", codigo: 'PGRST205' },
    });
  });

  it('limita la profundidad de causas cíclicas', () => {
    const primero: Error & { cause?: unknown } = new Error('primero');
    const segundo = new Error('segundo', { cause: primero });
    primero.cause = segundo;

    const descripcion = describirError(primero);

    expect(descripcion).toMatchObject({
      tipo: 'Error',
      mensaje: 'primero',
      causa: { tipo: 'Error', mensaje: 'segundo' },
    });
    expect(JSON.stringify(descripcion)).toContain('[causa truncada]');
  });

  it('no escribe un código vacío', () => {
    expect(describirError({ message: 'TypeError: Failed to fetch', code: '' })).toEqual({ tipo: 'Error', mensaje: 'TypeError: Failed to fetch' });
  });

  it('nombra las consultas sin el id del usuario', () => {
    expect(nombreConsulta(['privado', ID, 'pedidos'])).toBe('privado/pedidos');
    expect(nombreConsulta(['productos'])).toBe('productos');
    expect(nombreConsulta([])).toBe('consulta');
  });
});

describe('llamadas a la API vigiladas', () => {
  it('registra un error HTTP con su código técnico, sin la consulta ni la clave', async () => {
    const base = async () => Response.json({ code: 'PGRST205', message: 'no existe' }, { status: 404 });
    const respuesta = await fetchVigilado(base)(`https://x.supabase.co/rest/v1/pedidos?comprador_id=eq.${ID}`, {
      headers: { apikey: 'sb_publishable_secreta' },
    });
    expect(respuesta.status).toBe(404); // no cambia la respuesta
    const [evento] = recientes();
    expect(evento).toMatchObject({ nivel: 'aviso', evento: 'api_error', ruta: '/rest/v1/pedidos', estadoHttp: 404, codigo: 'PGRST205' });
    expect(JSON.stringify(evento)).not.toContain(ID);
    expect(JSON.stringify(evento)).not.toContain('secreta');
  });

  it('un 500 es error; una respuesta correcta y rápida no deja rastro', async () => {
    await fetchVigilado(async () => new Response('fallo', { status: 503 }))('https://x.supabase.co/auth/v1/token');
    expect(recientes()[0]).toMatchObject({ nivel: 'error', estadoHttp: 503, ruta: '/auth/v1/token' });
    vaciarRegistro();
    await fetchVigilado(async () => Response.json([]))('https://x.supabase.co/rest/v1/zonas');
    expect(recientes()).toEqual([]);
  });

  it('corta una llamada que no responde y lo registra', async () => {
    const colgada: typeof fetch = (_e, init) =>
      new Promise((_r, rechazar) => init?.signal?.addEventListener('abort', () => rechazar(init.signal?.reason)));
    await expect(fetchVigilado(colgada, 30)('https://x.supabase.co/rest/v1/productos')).rejects.toThrow();
    expect(recientes()[0]).toMatchObject({ nivel: 'error', evento: 'api_sin_respuesta', limiteMs: 30 });
  });

  it('registra cuando no hay red', async () => {
    const sinRed: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    await expect(fetchVigilado(sinRed)('https://x.supabase.co/rest/v1/productos')).rejects.toThrow('Failed to fetch');
    expect(recientes()[0]).toMatchObject({ evento: 'api_inalcanzable', motivo: 'Failed to fetch' });
  });
});

describe('indicador de disponibilidad', () => {
  const reloj = (...tiempos: number[]) => () => tiempos.shift() ?? 0;

  it('disponible, lento (límite exacto de 2000 ms) y caído', async () => {
    expect(await comprobarDisponibilidad(async () => [], reloj(0, 1999))).toEqual({ estado: 'disponible', ms: 1999 });
    expect(await comprobarDisponibilidad(async () => [], reloj(0, 2000))).toEqual({ estado: 'lento', ms: 2000 });
    const caido = await comprobarDisponibilidad(async () => {
      throw new Error('Failed to fetch');
    }, reloj(0, 15));
    expect(caido).toEqual({ estado: 'caido', ms: 15, detalle: 'Failed to fetch' });
    expect(recientes()[0]).toMatchObject({ nivel: 'error', evento: 'disponibilidad', estado: 'caido' });
  });
});

// Integración: cliente de Supabase real + servicio de pedidos + registro, con la red simulada.
describe('integración: fallo de la API de pedidos', () => {
  const original = globalThis.fetch;
  afterAll(() => {
    globalThis.fetch = original;
  });

  it('si falta la tabla de pedidos, la persona ve un mensaje claro y el equipo ve la causa en el registro', async () => {
    globalThis.fetch = async () =>
      Response.json(
        { code: 'PGRST205', message: "Could not find the table 'public.pedidos' in the schema cache" },
        { status: 404 },
      );
    const { pedidos } = crearServicios('https://ejemplo.supabase.co', 'sb_publishable_de_prueba');

    const fallo = pedidos.misPedidos();
    await expect(fallo).rejects.toBeInstanceOf(ErrorCuenta);
    await expect(fallo).rejects.toThrow('Revisa tu conexión');

    const evento = recientes().find((e) => e.evento === 'api_error');
    expect(evento).toMatchObject({ metodo: 'GET', ruta: '/rest/v1/pedidos', estadoHttp: 404, codigo: 'PGRST205' });
    expect(JSON.stringify(recientes())).not.toContain('sb_publishable_de_prueba');
  });

  it('sin red, la consulta falla de inmediato (un intento; los reintentos los decide TanStack Query)', async () => {
    let llamadas = 0;
    globalThis.fetch = async () => {
      llamadas++;
      throw new TypeError('Failed to fetch');
    };
    const { pedidos } = crearServicios('https://ejemplo.supabase.co', 'sb_publishable_de_prueba');
    const inicio = performance.now();
    await expect(pedidos.misPedidos()).rejects.toThrow('Revisa tu conexión');
    expect(llamadas).toBe(1);
    expect(performance.now() - inicio).toBeLessThan(500);
    expect(recientes()[0]).toMatchObject({ evento: 'api_inalcanzable', ruta: '/rest/v1/pedidos' });
  });
});
