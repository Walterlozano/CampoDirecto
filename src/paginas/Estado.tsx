import { useQuery } from '@tanstack/react-query';
import { Activity, CircleCheck, CircleX, Clock } from 'lucide-react';
import { obtenerServicios, usaDatosDeEjemplo } from '../datos/repositorio.ts';
import { comprobarDisponibilidad, type EstadoServicio } from '../observabilidad/disponibilidad.ts';
import { recientes, VERSION } from '../observabilidad/registro.ts';

const ESTILO: Record<EstadoServicio, { texto: string; clase: string; Icono: typeof CircleCheck }> = {
  disponible: { texto: 'Disponible', clase: 'bg-verde-claro text-profundo', Icono: CircleCheck },
  lento: { texto: 'Responde lento', clase: 'bg-ambar-claro text-ambar-oscuro', Icono: Clock },
  caido: { texto: 'No responde', clase: 'border border-error text-error', Icono: CircleX },
};

const hora = new Intl.DateTimeFormat('es-CO', { timeStyle: 'medium' });

/** Indicador de disponibilidad y últimos eventos de este navegador, para investigar un fallo. */
export function Estado() {
  const sonda = useQuery({
    queryKey: ['estado-servicio'],
    queryFn: () => comprobarDisponibilidad(async () => (await obtenerServicios()).repositorio.zonas()),
    staleTime: 0,
    retry: false,
  });
  const eventos = recientes().slice(0, 20);

  return (
    <div className="flex flex-col gap-6">
      <title>Estado del servicio | CampoDirecto</title>
      <div>
        <h1 className="text-h3 font-bold md:text-h1">Estado del servicio</h1>
        <p className="mt-1 text-debil">Comprueba si la plataforma responde. Útil para reportar un problema.</p>
      </div>

      <section aria-labelledby="indicadores" className="tarjeta flex flex-col gap-4 p-5 md:p-6">
        <h2 id="indicadores" className="text-h4 font-medium">
          Indicadores
        </h2>
        <dl className="grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-apoyo text-debil">Datos</dt>
            <dd role="status" aria-live="polite">
              {sonda.isPending ? (
                <span className="text-debil">Comprobando…</span>
              ) : (
                (() => {
                  const { texto, clase, Icono } = ESTILO[sonda.data?.estado ?? 'caido'];
                  return (
                    <span className={`insignia ${clase}`}>
                      <Icono aria-hidden="true" className="size-4 shrink-0" />
                      {texto}
                      {sonda.data && ` · ${sonda.data.ms} ms`}
                    </span>
                  );
                })()
              )}
            </dd>
          </div>
          <div>
            <dt className="text-apoyo text-debil">Fuente</dt>
            <dd>{usaDatosDeEjemplo ? 'Datos de ejemplo (sin Supabase)' : 'Supabase'}</dd>
          </div>
          <div>
            <dt className="text-apoyo text-debil">Versión</dt>
            <dd className="font-mono">{VERSION.slice(0, 12)}</dd>
          </div>
        </dl>
        {sonda.data?.detalle && <p className="text-apoyo text-error">Detalle: {sonda.data.detalle}</p>}
        <button type="button" className="boton boton-contorno self-start" disabled={sonda.isFetching} onClick={() => void sonda.refetch()}>
          <Activity aria-hidden="true" className="size-4" />
          {sonda.isFetching ? 'Comprobando…' : 'Comprobar de nuevo'}
        </button>
      </section>

      <section aria-labelledby="eventos" className="flex flex-col gap-3">
        <h2 id="eventos" className="titulo-seccion">
          Últimos eventos de este navegador
        </h2>
        <p className="text-apoyo text-debil">
          Sin datos personales: correos, nombres, direcciones, tokens e identificadores se ocultan antes de guardarse.
          También quedan en la consola del navegador (F12), una línea JSON por evento.
        </p>
        {eventos.length === 0 ? (
          <p className="text-debil">Aún no hay eventos.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {eventos.map((e, i) => (
              <li key={`${e.momento}-${i}`} className="tarjeta flex flex-col gap-1 p-3 text-apoyo">
                <p className="flex flex-wrap items-center gap-2">
                  <span className={e.nivel === 'error' ? 'font-semibold text-error' : e.nivel === 'aviso' ? 'font-semibold text-ambar-oscuro' : 'text-debil'}>
                    {e.nivel}
                  </span>
                  <span className="font-mono">{e.evento}</span>
                  <span className="text-debil">{hora.format(new Date(e.momento))}</span>
                </p>
                <pre className="overflow-x-auto font-mono text-xs whitespace-pre-wrap text-debil">
                  {JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k]) => !['momento', 'nivel', 'evento', 'version'].includes(k))))}
                </pre>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
