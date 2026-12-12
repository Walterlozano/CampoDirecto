import { CircleCheck, CircleX } from 'lucide-react';
import { Cargando, Fallo } from '../componentes/Estados.tsx';
import { VerificadorCobertura } from '../componentes/VerificadorCobertura.tsx';
import { useZonas } from '../datos/consultas.ts';
import { formatoHora, formatoPrecio } from '../dominio/formato.ts';

export function Entregas() {
  const zonas = useZonas();
  const cubiertas = zonas.data?.flatMap((z) => (z.entrega ? [{ ...z, entrega: z.entrega }] : []));
  const sinCobertura = zonas.data?.filter((z) => !z.entrega);

  return (
    <div className="flex flex-col gap-6">
      <title>Entregas y cobertura | CampoDirecto</title>
      <h1 className="text-h3 font-bold md:text-h1">Entregas y cobertura</h1>
      <VerificadorCobertura />
      {zonas.isPending && <Cargando texto="Cargando zonas" />}
      {zonas.isError && <Fallo alReintentar={() => void zonas.refetch()} />}
      {cubiertas && (
        <section>
          <h2 className="text-h4 font-medium">Dónde entregamos</h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {cubiertas.map((z) => (
              <li key={z.id} className="tarjeta p-4">
                <h3 className="flex items-center gap-2 text-cuerpo font-medium">
                  <CircleCheck aria-hidden="true" className="size-5 text-marca" />
                  {z.nombre}
                </h3>
                <p>Envío: {formatoPrecio(z.entrega.costoEnvio)}</p>
                <p className="text-debil">
                  {z.entrega.ventanas.map((v) => `${formatoHora(v.inicio)} a ${formatoHora(v.fin)}`).join(' o ')}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {sinCobertura && sinCobertura.length > 0 && (
        <section>
          <h2 className="text-h4 font-medium">Todavía no llegamos a</h2>
          <p className="mt-1 flex gap-2">
            <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-debil" />
            {new Intl.ListFormat('es').format(sinCobertura.map((z) => z.nombre))}.
          </p>
        </section>
      )}
    </div>
  );
}
