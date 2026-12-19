import { useQueryClient } from '@tanstack/react-query';
import { LogOut, MapPin, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Cargando, Fallo, MensajeError, MensajeExito } from '../componentes/Estados.tsx';
import { Campo, leerCampos, useEnvio } from '../componentes/Formulario.tsx';
import { TarjetaAvisos } from '../componentes/TarjetaAvisos.tsx';
import { useDirecciones, useZonas } from '../datos/consultas.ts';
import { obtenerServicios } from '../datos/repositorio.ts';
import type { Perfil } from '../dominio/cuentas.ts';

const ETIQUETA_ROL: Record<Perfil['rol'], string> = {
  comprador: 'Comprador',
  productor: 'Productor',
  administrador: 'Administrador',
};

export function Cuenta({ perfil }: { perfil: Perfil }) {
  const salida = useEnvio();
  const navegar = useNavigate();
  return (
    <div className="flex flex-col gap-5">
      <title>Mi cuenta | CampoDirecto</title>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-h3 font-bold md:text-h1">Mi cuenta</h1>
          <p className="text-debil">
            {perfil.correo} · {ETIQUETA_ROL[perfil.rol]}
          </p>
        </div>
        <button
          type="button"
          className="boton boton-contorno"
          disabled={salida.enviando}
          onClick={() =>
            void salida.enviar(async () => {
              await (await obtenerServicios()).cuentas.salir();
              await navegar('/', { replace: true });
            })
          }
        >
          <LogOut aria-hidden="true" className="size-5" />
          Cerrar sesión
        </button>
      </div>
      {salida.error && <MensajeError>{salida.error}</MensajeError>}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <DatosPersonales key={perfil.id} perfil={perfil} />
        {perfil.rol === 'comprador' && <Direcciones usuarioId={perfil.id} />}
        <TarjetaAvisos rol={perfil.rol} />
      </div>
    </div>
  );
}

function DatosPersonales({ perfil }: { perfil: Perfil }) {
  const [guardado, setGuardado] = useState(false);
  const { enviando, error, enviar } = useEnvio();

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const campo = leerCampos(e);
    setGuardado(false);
    void enviar(async () =>
      (await obtenerServicios()).cuentas.guardarPerfil({ nombre: campo('nombre'), telefono: campo('telefono') }),
    ).then(setGuardado);
  }

  return (
    <section aria-labelledby="datos" className="tarjeta p-5 md:p-6">
      <h2 id="datos" className="text-h4 font-medium">
        Datos personales
      </h2>
      <form onSubmit={alEnviar} className="mt-4 flex flex-col gap-4">
        <Campo
          etiqueta="Nombre completo"
          name="nombre"
          defaultValue={perfil.nombre}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
        />
        <Campo
          etiqueta="Teléfono"
          ayuda="Opcional. Solo números, espacios y +."
          name="telefono"
          type="tel"
          defaultValue={perfil.telefono}
          pattern="[0-9+ ]{7,20}"
          title="Entre 7 y 20 números"
          autoComplete="tel"
        />
        {error && <MensajeError>{error}</MensajeError>}
        {guardado && <MensajeExito>Guardamos tus datos.</MensajeExito>}
        <button type="submit" className="boton boton-primario self-start" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </form>
    </section>
  );
}

function Direcciones({ usuarioId }: { usuarioId: string }) {
  const consultas = useQueryClient();
  const direcciones = useDirecciones(usuarioId);
  const zonas = useZonas();
  const { enviando, error, enviar } = useEnvio();
  const recargar = () => consultas.invalidateQueries({ queryKey: ['privado', usuarioId, 'direcciones'] });

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const formulario = e.currentTarget;
    const campo = leerCampos(e);
    void enviar(async () => {
      const { cuentas } = await obtenerServicios();
      await cuentas.agregarDireccion({
        direccion: campo('direccion'),
        indicaciones: campo('indicaciones'),
        municipioId: campo('municipio'),
      });
      formulario.reset();
      await recargar();
    });
  }

  return (
    <section aria-labelledby="direcciones" className="tarjeta p-5 md:p-6">
      <h2 id="direcciones" className="text-h4 font-medium">
        Mis direcciones
      </h2>
      <div className="mt-4 flex flex-col gap-4">
        {direcciones.isPending && <Cargando texto="Cargando direcciones" tarjetas={false} />}
        {direcciones.isError && <Fallo alReintentar={() => void direcciones.refetch()} />}
        {direcciones.data?.length === 0 && <p className="text-debil">Aún no tienes direcciones guardadas.</p>}
        {direcciones.data && direcciones.data.length > 0 && (
          <ul className="divide-y divide-trazo-debil">
            {direcciones.data.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-2">
                <MapPin aria-hidden="true" className="size-5 shrink-0 text-marca" />
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <p className="font-medium">
                    {d.direccion}, {d.municipio.nombre}
                  </p>
                  {d.indicaciones && <p className="text-apoyo text-debil">{d.indicaciones}</p>}
                </div>
                <button
                  type="button"
                  className="grid size-11 shrink-0 place-items-center rounded-full text-marca hover:bg-verde-claro"
                  aria-label={`Quitar dirección ${d.direccion}`}
                  disabled={enviando}
                  onClick={() =>
                    void enviar(async () => {
                      await (await obtenerServicios()).cuentas.quitarDireccion(d.id);
                      await recargar();
                    })
                  }
                >
                  <Trash2 aria-hidden="true" className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <MensajeError>{error}</MensajeError>}
        <form onSubmit={alEnviar} className="flex flex-col gap-4 border-t border-trazo-debil pt-4">
          <h3 className="text-cuerpo font-medium">Agregar dirección</h3>
          <label className="flex flex-col gap-1 font-medium">
            Municipio
            <select name="municipio" required defaultValue="" className="campo font-normal">
              <option value="" disabled>
                Elige un municipio
              </option>
              {zonas.data
                ?.filter((z) => z.entrega)
                .map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.nombre}
                  </option>
                ))}
            </select>
          </label>
          <Campo
            etiqueta="Dirección"
            name="direccion"
            required
            minLength={5}
            maxLength={160}
            autoComplete="street-address"
          />
          <Campo etiqueta="Indicaciones" ayuda="Opcional. Por ejemplo: portón verde." name="indicaciones" maxLength={200} />
          <p className="text-apoyo text-debil">
            Solo aparecen los municipios con entrega.{' '}
            <Link to="/ayuda/entregas" className="enlace">
              Ver cobertura
            </Link>
          </p>
          <button type="submit" className="boton boton-contorno self-start" disabled={enviando}>
            Agregar dirección
          </button>
        </form>
      </div>
    </section>
  );
}
