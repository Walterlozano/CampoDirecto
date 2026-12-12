import { CircleCheck, CircleX, MapPin, TriangleAlert } from 'lucide-react';
import { useId, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useZonas } from '../datos/consultas.ts';
import { formatoHora, formatoPrecio } from '../dominio/formato.ts';
import type { Zona } from '../dominio/tipos.ts';
import { useMunicipio } from '../estado/municipio.tsx';

export const horarios = (entrega: NonNullable<Zona['entrega']>) =>
  entrega.ventanas.map((v) => `${formatoHora(v.inicio)} a ${formatoHora(v.fin)}`).join(' o ');

/** Mejora 1: la cobertura se puede consultar antes de elegir productos. */
export function VerificadorCobertura({ className = '' }: { className?: string }) {
  const id = useId();
  const zonas = useZonas();
  const { texto, consultar, resultado } = useMunicipio();
  const invalido = resultado?.tipo === 'desconocido';

  function verificar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    consultar(String(new FormData(e.currentTarget).get('municipio') ?? '').trim());
    if (zonas.isError) void zonas.refetch();
  }

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className={`rounded-2xl border border-trazo-debil bg-fondo p-4 shadow-suave md:p-5 ${className}`}
    >
      <h2 id={`${id}-titulo`} className="flex items-center gap-2 text-cuerpo font-medium">
        <MapPin aria-hidden="true" className="size-5 text-marca" />
        ¿Entregamos en tu zona?
      </h2>
      <form onSubmit={verificar} className="mt-3 flex flex-wrap gap-2">
        <input
          name="municipio"
          list={`${id}-municipios`}
          defaultValue={texto}
          required
          autoComplete="address-level2"
          aria-label="Tu municipio"
          aria-invalid={invalido}
          aria-describedby={`${id}-resultado`}
          placeholder="Tu municipio"
          className={`campo w-auto min-w-0 flex-1 basis-32 ${invalido ? 'border-error' : ''}`}
        />
        <datalist id={`${id}-municipios`}>
          {zonas.data?.map((z) => (
            <option key={z.id} value={z.nombre} />
          ))}
        </datalist>
        <button type="submit" className="boton boton-primario">
          Verificar
        </button>
      </form>
      <div id={`${id}-resultado`} role="status">
        {zonas.isError && texto && (
          <p className="mt-3 flex gap-2 text-error">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            No pudimos consultar la cobertura. Inténtalo de nuevo.
          </p>
        )}
        {invalido && (
          <p className="mt-3 flex gap-2 text-error">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            No reconocemos ese municipio. Elige uno de la lista.
          </p>
        )}
        {resultado?.tipo === 'sin-cobertura' && (
          <p className="mt-3 flex gap-2">
            <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-debil" />
            <span>
              Todavía no entregamos en {resultado.zona.nombre}.{' '}
              <Link to="/ayuda/entregas" className="enlace">
                Ver zonas con entrega
              </Link>
            </span>
          </p>
        )}
        {resultado?.tipo === 'cubierto' && (
          <p className="mt-3 flex gap-2">
            <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-marca" />
            <span>
              Sí entregamos en {resultado.zona.nombre}. Envío: {formatoPrecio(resultado.entrega.costoEnvio)}. Horarios:{' '}
              {horarios(resultado.entrega)}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
