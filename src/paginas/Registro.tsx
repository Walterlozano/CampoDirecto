import { ShoppingBasket, Tractor } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { MensajeError } from '../componentes/Estados.tsx';
import { Campo, CampoContrasena, leerCampos, MarcoCuenta, useEnvio } from '../componentes/Formulario.tsx';
import { useZonas } from '../datos/consultas.ts';
import { obtenerServicios } from '../datos/repositorio.ts';
import { inicioDeRol, rutaSegura } from '../dominio/cuentas.ts';
import { useSesion } from '../estado/sesion.tsx';

const OPCIONES = [
  { rol: 'comprador', titulo: 'Quiero comprar', texto: 'Para tu casa, restaurante o tienda.', Icono: ShoppingBasket },
  { rol: 'productor', titulo: 'Quiero vender', texto: 'Para fincas y asociaciones.', Icono: Tractor },
] as const;

export function Registro() {
  const { perfil } = useSesion();
  const zonas = useZonas();
  const [params] = useSearchParams();
  const [rol, setRol] = useState<'comprador' | 'productor'>(
    params.get('rol') === 'productor' ? 'productor' : 'comprador',
  );
  const [correoEnviado, setCorreoEnviado] = useState('');
  const { enviando, error, enviar } = useEnvio();
  const volver = params.get('volver');

  if (perfil) return <Navigate to={rutaSegura(volver, inicioDeRol(perfil.rol))} replace />;

  if (correoEnviado)
    return (
      <MarcoCuenta titulo="Revisa tu correo">
        <p role="status">
          Si <strong>{correoEnviado}</strong> puede registrarse, te enviamos un enlace para confirmar la cuenta. Mira también
          en la carpeta de correo no deseado.
        </p>
        <Link to="/ingresar" className="boton boton-primario self-start">
          Ir a Ingresar
        </Link>
      </MarcoCuenta>
    );

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const campo = leerCampos(e);
    const correo = campo('correo');
    const base = { nombre: campo('nombre'), correo, contrasena: campo('contrasena') };
    void enviar(async () => {
      const { cuentas } = await obtenerServicios();
      const resultado = await cuentas.registrar(
        rol === 'productor'
          ? { ...base, rol, finca: campo('finca'), municipioId: campo('municipio') }
          : { ...base, rol },
      );
      if (resultado === 'confirmar-correo') setCorreoEnviado(correo);
    });
  }

  return (
    <MarcoCuenta titulo="Crear cuenta">
      <form onSubmit={alEnviar} className="flex flex-col gap-4">
        <fieldset>
          <legend className="mb-2 font-medium">¿Qué quieres hacer?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {OPCIONES.map(({ rol: r, titulo, texto, Icono }) => (
              <label
                key={r}
                className="flex cursor-pointer items-start gap-3 rounded-2xl border border-trazo-fuerte p-4 has-checked:border-marca has-checked:bg-verde-claro has-checked:ring-1 has-checked:ring-marca has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-profundo"
              >
                <input
                  type="radio"
                  name="rol"
                  value={r}
                  checked={rol === r}
                  onChange={() => setRol(r)}
                  className="mt-1 size-5 shrink-0 accent-marca outline-none"
                />
                <span>
                  <span className="flex items-center gap-2 font-titulo font-medium">
                    <Icono aria-hidden="true" className="size-5 text-marca" />
                    {titulo}
                  </span>
                  <span className="block text-apoyo text-debil">{texto}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Campo etiqueta="Nombre completo" name="nombre" required minLength={2} maxLength={80} autoComplete="name" />
        <Campo etiqueta="Correo" name="correo" type="email" required autoComplete="email" maxLength={254} />
        <CampoContrasena nueva />
        {rol === 'productor' && (
          <>
            <Campo etiqueta="Nombre de la finca o asociación" name="finca" required minLength={3} maxLength={80} />
            <label className="flex flex-col gap-1 font-medium">
              Municipio de la finca
              <select name="municipio" required defaultValue="" className="campo font-normal">
                <option value="" disabled>
                  Elige un municipio
                </option>
                {zonas.data?.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.nombre}
                  </option>
                ))}
              </select>
            </label>
            <p className="rounded-xl bg-ambar-claro p-3 text-apoyo text-ambar-oscuro">
              Revisaremos tu solicitud antes de publicar la finca en CampoDirecto.
            </p>
          </>
        )}
        {error && <MensajeError>{error}</MensajeError>}
        <button type="submit" className="boton boton-primario boton-grande" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>
      <p>
        ¿Ya tienes cuenta?{' '}
        <Link
          to={volver ? `/ingresar?volver=${encodeURIComponent(volver)}` : '/ingresar'}
          className="enlace inline-flex min-h-11 items-center"
        >
          Ingresar
        </Link>
      </p>
    </MarcoCuenta>
  );
}
