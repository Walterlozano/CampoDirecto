import { registrar } from './registro.ts';

/** Tiempo máximo de espera de una llamada a Supabase: sin él, una red caída deja la pantalla cargando para siempre. */
export const LIMITE_MS = 15_000;
/** Desde aquí una respuesta se registra como lenta. */
export const LENTA_MS = 3_000;

/** Solo la ruta: la consulta (?id=eq.…) puede llevar identificadores y no hace falta para investigar. */
function rutaDe(entrada: RequestInfo | URL) {
  const texto = entrada instanceof Request ? entrada.url : String(entrada);
  try {
    return new URL(texto).pathname;
  } catch {
    return texto.split('?')[0] ?? texto;
  }
}

/** Código técnico de error que devuelven PostgREST (`code`) o Auth (`error_code`); nunca el cuerpo completo. */
async function codigoDe(respuesta: Response): Promise<string | undefined> {
  try {
    const cuerpo = (await respuesta.clone().json()) as { code?: unknown; error_code?: unknown };
    const codigo = cuerpo.code ?? cuerpo.error_code;
    return typeof codigo === 'string' || typeof codigo === 'number' ? String(codigo) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Envuelve `fetch` para las llamadas a Supabase: pone un tiempo límite y registra fallos, errores HTTP y
 * respuestas lentas. No cambia la respuesta: supabase-js sigue manejando los errores como siempre.
 */
export function fetchVigilado(base: typeof fetch = fetch, limite = LIMITE_MS, lenta = LENTA_MS): typeof fetch {
  return async (entrada, init) => {
    const ruta = rutaDe(entrada);
    const metodo = init?.method ?? (entrada instanceof Request ? entrada.method : 'GET');
    const tiempo = AbortSignal.timeout(limite);
    const senal = init?.signal ? AbortSignal.any([init.signal, tiempo]) : tiempo;
    const inicio = performance.now();
    let respuesta: Response;
    try {
      respuesta = await base(entrada, { ...init, signal: senal });
    } catch (error) {
      const ms = Math.round(performance.now() - inicio);
      if (tiempo.aborted) registrar('error', 'api_sin_respuesta', { metodo, ruta, ms, limiteMs: limite });
      else if (!init?.signal?.aborted)
        registrar('error', 'api_inalcanzable', { metodo, ruta, ms, motivo: error instanceof Error ? error.message : String(error) });
      throw error;
    }
    const ms = Math.round(performance.now() - inicio);
    if (!respuesta.ok)
      registrar(respuesta.status >= 500 ? 'error' : 'aviso', 'api_error', {
        metodo,
        ruta,
        estadoHttp: respuesta.status,
        codigo: await codigoDe(respuesta),
        ms,
      });
    else if (ms >= lenta) registrar('aviso', 'api_lenta', { metodo, ruta, ms });
    return respuesta;
  };
}
