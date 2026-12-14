import { useQueryClient } from '@tanstack/react-query';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { obtenerServicios } from '../datos/repositorio.ts';
import { LIMITES_PRODUCTO, revisarProducto, UNIDADES, type DatosProducto, type ProductoPropio, type Unidad } from '../dominio/finca.ts';
import {
  CATEGORIAS,
  ETIQUETA_CATEGORIA,
  ETIQUETA_CULTIVO,
  TIPOS_CULTIVO,
  type Categoria,
  type TipoCultivo,
} from '../dominio/tipos.ts';
import { MensajeError } from './Estados.tsx';
import { Campo, useEnvio } from './Formulario.tsx';

const ETIQUETA_UNIDAD: Record<Unidad, string> = {
  kg: 'Kilo (kg)',
  libra: 'Libra',
  manojo: 'Manojo',
  unidad: 'Unidad',
  docena: 'Docena',
};

/** Crea un producto nuevo (sin `producto`) o edita uno de la finca. */
export function EditorProducto({
  producto,
  usuarioId,
  alTerminar,
}: {
  producto?: ProductoPropio;
  usuarioId: string;
  alTerminar: () => void;
}) {
  const consultas = useQueryClient();
  const { enviando, error, enviar } = useEnvio();
  const [aviso, setAviso] = useState('');
  const id = useId();

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const texto = (k: string) => String(f.get(k) ?? '').trim();
    const datos: DatosProducto = {
      nombre: texto('nombre'),
      descripcion: texto('descripcion'),
      categoria: texto('categoria') as Categoria,
      tipoCultivo: texto('tipoCultivo') as TipoCultivo,
      precio: Number(texto('precio')),
      unidad: texto('unidad') as Unidad,
      disponible: Number(texto('disponible')),
      publicado: f.get('publicado') === 'si',
    };
    const problema = revisarProducto(datos);
    if (problema) return setAviso(problema);
    setAviso('');
    void enviar(async () => {
      await (await obtenerServicios()).finca.guardarProducto(datos, producto?.id);
      await Promise.all([
        consultas.invalidateQueries({ queryKey: ['privado', usuarioId, 'mis-productos'] }),
        consultas.invalidateQueries({ queryKey: ['productos'] }),
      ]);
      alTerminar();
    });
  }

  return (
    <form
      onSubmit={guardar}
      aria-labelledby={`${id}-titulo`}
      className="flex animate-entrar flex-col gap-5 rounded-3xl border border-trazo-debil bg-relleno p-5 shadow-suave md:p-7"
    >
      <h3 id={`${id}-titulo`} className="font-titulo text-h4 font-semibold">
        {producto ? `Editar ${producto.nombre}` : 'Nuevo producto'}
      </h3>

      <div className="grid gap-4 md:grid-cols-2">
        <Campo
          etiqueta="Nombre"
          name="nombre"
          required
          minLength={LIMITES_PRODUCTO.nombre.min}
          maxLength={LIMITES_PRODUCTO.nombre.max}
          defaultValue={producto?.nombre}
          placeholder="Ej.: Tomate chonto"
          autoComplete="off"
        />
        <div className="grid grid-cols-2 gap-4">
          <Lista etiqueta="Categoría" name="categoria" valor={producto?.categoria}>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {ETIQUETA_CATEGORIA[c]}
              </option>
            ))}
          </Lista>
          <Lista etiqueta="Cultivo" name="tipoCultivo" valor={producto?.tipoCultivo}>
            {TIPOS_CULTIVO.map((t) => (
              <option key={t} value={t}>
                {ETIQUETA_CULTIVO[t].replace('Cultivo ', '')}
              </option>
            ))}
          </Lista>
        </div>

        <div className="flex flex-col gap-1 md:col-span-2">
          <label htmlFor={`${id}-descripcion`} className="font-medium">
            Descripción <span className="font-normal text-debil">(opcional)</span>
          </label>
          <textarea
            id={`${id}-descripcion`}
            name="descripcion"
            rows={3}
            maxLength={LIMITES_PRODUCTO.descripcion}
            defaultValue={producto?.descripcion}
            placeholder="Cómo es, cuándo se cosecha, para qué sirve…"
            className="campo min-h-24 py-3"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Campo
            etiqueta="Precio (COP)"
            name="precio"
            type="number"
            inputMode="numeric"
            required
            min={LIMITES_PRODUCTO.precio.min}
            max={LIMITES_PRODUCTO.precio.max}
            step={1}
            defaultValue={producto?.precio}
          />
          <Lista etiqueta="Se vende por" name="unidad" valor={producto?.unidad}>
            {UNIDADES.map((u) => (
              <option key={u} value={u}>
                {ETIQUETA_UNIDAD[u]}
              </option>
            ))}
          </Lista>
        </div>
        <Campo
          etiqueta="Cantidad disponible"
          name="disponible"
          type="number"
          inputMode="numeric"
          required
          min={0}
          max={LIMITES_PRODUCTO.disponible}
          step={1}
          defaultValue={producto ? Math.floor(producto.disponible) : undefined}
          ayuda="Se descuenta sola con cada pedido."
        />
      </div>

      <label className="flex min-h-11 items-center gap-3 self-start">
        <input
          type="checkbox"
          name="publicado"
          value="si"
          defaultChecked={producto?.publicado ?? true}
          className="size-5 accent-marca"
        />
        <span>
          <span className="font-medium">Publicado</span>
          <span className="block text-apoyo text-debil">Si lo desmarcas, queda pausado y los compradores no lo ven.</span>
        </span>
      </label>

      {(aviso || error) && <MensajeError>{aviso || error}</MensajeError>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="boton boton-primario" disabled={enviando}>
          {enviando ? 'Guardando…' : producto ? 'Guardar cambios' : 'Publicar producto'}
        </button>
        <button type="button" className="boton boton-contorno" disabled={enviando} onClick={alTerminar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Lista({
  etiqueta,
  name,
  valor,
  children,
}: {
  etiqueta: string;
  name: string;
  valor?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {etiqueta}
      </label>
      <select id={id} name={name} required defaultValue={valor ?? ''} className="campo font-normal">
        <option value="" disabled>
          Elige…
        </option>
        {children}
      </select>
    </div>
  );
}
