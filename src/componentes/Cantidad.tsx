import { Minus, Plus, Trash2 } from 'lucide-react';
import type { Ref } from 'react';
import { formatoCantidad } from '../dominio/formato.ts';
import type { Producto } from '../dominio/tipos.ts';

const BOTON =
  'grid size-11 shrink-0 place-items-center rounded-full border border-trazo-fuerte bg-fondo text-marca transition-colors hover:bg-verde-claro disabled:cursor-not-allowed disabled:border-trazo-debil disabled:text-trazo-fuerte disabled:hover:bg-fondo';

export function Cantidad({
  producto,
  valor,
  alCambiar,
  alQuitar,
  compacta = false,
  refMas,
}: {
  producto: Producto;
  valor: number;
  alCambiar(valor: number): void;
  /** Si se da, en 1 el botón de restar quita el producto. */
  alQuitar?: () => void;
  compacta?: boolean;
  refMas?: Ref<HTMLButtonElement>;
}) {
  const quita = alQuitar !== undefined && valor <= 1;
  return (
    <div
      role="group"
      aria-label={`Cantidad de ${producto.nombre}`}
      className={`flex items-center ${compacta ? 'w-full justify-between' : 'gap-2'}`}
    >
      <button
        type="button"
        className={BOTON}
        aria-label={quita ? `Quitar ${producto.nombre}` : 'Disminuir cantidad'}
        disabled={valor <= 1 && !quita}
        onClick={() => (quita ? alQuitar() : alCambiar(valor - 1))}
      >
        {quita ? <Trash2 aria-hidden="true" className="size-5" /> : <Minus aria-hidden="true" className="size-5" />}
      </button>
      <output aria-live="polite" className={`text-center font-semibold ${compacta ? 'flex-1' : 'min-w-20'}`}>
        {compacta ? (
          <>
            {valor}
            <span className="sr-only"> {formatoCantidad(valor, producto.unidad).replace(/^\S+ /, '')}</span>
          </>
        ) : (
          formatoCantidad(valor, producto.unidad)
        )}
      </output>
      <button
        ref={refMas}
        type="button"
        className={BOTON}
        aria-label="Aumentar cantidad"
        disabled={valor >= Math.floor(producto.disponible)}
        onClick={() => alCambiar(valor + 1)}
      >
        <Plus aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
