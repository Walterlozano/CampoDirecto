import { BadgeCheck, CircleX, Clock, MapPin } from 'lucide-react';
import { Cargando, Fallo, Vacio } from '../componentes/Estados.tsx';
import { useMiFinca } from '../datos/consultas.ts';
import type { MiFinca as Datos, Perfil } from '../dominio/cuentas.ts';

const ESTADO: Record<Datos['estado'], { texto: string; detalle: string; Icono: typeof Clock; clase: string }> = {
  pendiente: {
    texto: 'Solicitud en revisión',
    detalle: 'Cuando validemos tu finca, aparecerá en CampoDirecto.',
    Icono: Clock,
    clase: 'bg-ambar-claro text-ambar-oscuro',
  },
  validada: {
    texto: 'Cuenta validada',
    detalle: 'Tu finca ya es visible para los compradores.',
    Icono: BadgeCheck,
    clase: 'bg-verde-claro text-profundo',
  },
  rechazada: {
    texto: 'Solicitud no aprobada',
    detalle: 'Tu finca no es visible para los compradores.',
    Icono: CircleX,
    clase: 'bg-fondo text-error',
  },
};

export function MiFinca({ perfil }: { perfil: Perfil }) {
  const finca = useMiFinca(perfil.id);
  const estado = finca.data && ESTADO[finca.data.estado];
  return (
    <div className="flex flex-col gap-5">
      <title>Mi finca | CampoDirecto</title>
      <div className="rounded-3xl bg-marca p-6 text-fondo md:p-10">
        <h1 className="text-h3 font-bold md:text-h1">Mi finca</h1>
        {finca.data && (
          <p className="mt-1 flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-5 shrink-0" />
            {finca.data.nombre} · {finca.data.municipio.nombre}
          </p>
        )}
        {estado && (
          <p className={`insignia mt-3 ${estado.clase}`}>
            <estado.Icono aria-hidden="true" className="size-4" />
            {estado.texto}
          </p>
        )}
      </div>
      {finca.isPending && <Cargando texto="Cargando tu finca" tarjetas={false} />}
      {finca.isError && <Fallo alReintentar={() => void finca.refetch()} />}
      {finca.data === null && <Vacio titulo="Tu cuenta aún no tiene una finca asociada." />}
      {estado && <p>{estado.detalle}</p>}
      {finca.data && (
        <Vacio titulo="Muy pronto">
          <p>Aquí gestionarás tus pedidos recibidos y tu catálogo.</p>
        </Vacio>
      )}
    </div>
  );
}
