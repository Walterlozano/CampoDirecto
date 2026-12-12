import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { MensajeError } from '../componentes/Estados.tsx';
import { Campo, CampoContrasena, leerCampos, MarcoCuenta, useEnvio } from '../componentes/Formulario.tsx';
import { obtenerServicios, usaDatosDeEjemplo } from '../datos/repositorio.ts';
import { inicioDeRol, rutaSegura } from '../dominio/cuentas.ts';
import { useSesion } from '../estado/sesion.tsx';

export function Ingresar() {
  const { perfil } = useSesion();
  const [params] = useSearchParams();
  const { enviando, error, enviar } = useEnvio();
  const volver = params.get('volver');

  if (perfil) return <Navigate to={rutaSegura(volver, inicioDeRol(perfil.rol))} replace />;

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const campo = leerCampos(e);
    void enviar(async () => (await obtenerServicios()).cuentas.ingresar(campo('correo'), campo('contrasena')));
  }

  return (
    <MarcoCuenta titulo="Ingresar">
      <form onSubmit={alEnviar} className="flex flex-col gap-4">
        <Campo etiqueta="Correo" name="correo" type="email" required autoComplete="email" maxLength={254} />
        <CampoContrasena />
        <Link to="/recuperar" className="enlace inline-flex min-h-11 items-center self-start">
          Olvidé mi contraseña
        </Link>
        {error && <MensajeError>{error}</MensajeError>}
        <button type="submit" className="boton boton-primario boton-grande" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
      <p>
        ¿No tienes cuenta?{' '}
        <Link
          to={volver ? `/registro?volver=${encodeURIComponent(volver)}` : '/registro'}
          className="enlace inline-flex min-h-11 items-center"
        >
          Crear cuenta
        </Link>
      </p>
      {usaDatosDeEjemplo && <CuentasDemo />}
    </MarcoCuenta>
  );
}

type Demo = typeof import('../datos/cuentas-ejemplo.ts');

/** Acceso rápido para mostrar el proyecto sin Supabase. No aparece cuando está configurado. */
function CuentasDemo() {
  const [demo, setDemo] = useState<Demo | null>(null);
  const { enviando, error, enviar } = useEnvio();

  useEffect(() => {
    let activo = true;
    import('../datos/cuentas-ejemplo.ts').then(
      (m) => activo && setDemo(m),
      () => {},
    );
    return () => {
      activo = false;
    };
  }, []);

  if (!demo) return null;
  return (
    <section aria-labelledby="demo" className="rounded-2xl border border-trazo-debil bg-relleno p-4">
      <h2 id="demo" className="text-cuerpo font-medium">
        Modo de demostración
      </h2>
      <p className="text-apoyo text-debil">Entra con una cuenta de ejemplo. Todo se borra al recargar la página.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {demo.CUENTAS_DEMO.map((c) => (
          <button
            key={c.rol}
            type="button"
            className="chip"
            disabled={enviando}
            onClick={() =>
              void enviar(async () => (await obtenerServicios()).cuentas.ingresar(c.correo, demo.CONTRASENA_DEMO))
            }
          >
            {c.rol.replace(/^./, (l) => l.toUpperCase())}
          </button>
        ))}
      </div>
      {error && <MensajeError>{error}</MensajeError>}
    </section>
  );
}
