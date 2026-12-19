import { Bell, BellOff } from 'lucide-react';
import type { Perfil } from '../dominio/cuentas.ts';
import { useAvisos } from '../estado/avisos.tsx';
import { MensajeError, MensajeExito } from './Estados.tsx';
import { useEnvio } from './Formulario.tsx';

const QUE_AVISA: Record<'comprador' | 'productor', string> = {
  comprador: 'Te avisamos cuando tu pedido se esté preparando, vaya en camino, llegue o la finca no pueda atenderlo.',
  productor: 'Te avisamos cuando llegue un pedido nuevo o un comprador cancele uno.',
};

/** Activa o desactiva los avisos del navegador sobre los pedidos. */
export function TarjetaAvisos({ rol }: { rol: Perfil['rol'] }) {
  const { soportados, permiso, activos, activar, desactivar } = useAvisos();
  const { enviando, error, enviar } = useEnvio();
  if (rol !== 'comprador' && rol !== 'productor') return null;

  return (
    <section aria-labelledby="avisos" className="tarjeta flex flex-col gap-4 p-5 md:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-verde-claro text-profundo">
          {activos ? <Bell aria-hidden="true" className="size-5" /> : <BellOff aria-hidden="true" className="size-5" />}
        </span>
        <div>
          <h2 id="avisos" className="text-h4 font-medium">
            Avisos de pedidos
          </h2>
          <p className="text-debil">{QUE_AVISA[rol]}</p>
        </div>
      </div>

      {!soportados ? (
        <p>Este navegador no permite avisos. Prueba con Chrome, Edge o Firefox.</p>
      ) : permiso === 'denied' ? (
        <p role="status">
          Bloqueaste los avisos para este sitio. Para activarlos, permítelos en la configuración del navegador (el
          candado junto a la dirección) y vuelve aquí.
        </p>
      ) : activos ? (
        <>
          <MensajeExito>Avisos activados en este navegador.</MensajeExito>
          <button type="button" className="boton boton-contorno self-start" onClick={desactivar}>
            Desactivar avisos
          </button>
        </>
      ) : (
        <button
          type="button"
          className="boton boton-primario self-start"
          disabled={enviando}
          onClick={() => void enviar(activar)}
        >
          <Bell aria-hidden="true" className="size-5" />
          {enviando ? 'Activando…' : 'Activar avisos'}
        </button>
      )}
      {error && <MensajeError>{error}</MensajeError>}
      <p className="text-apoyo text-debil">
        Llegan mientras CampoDirecto esté abierto en alguna pestaña, aunque estés en otra.
      </p>
    </section>
  );
}
