import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Cargando, MensajeError, MensajeExito } from '../componentes/Estados.tsx';
import { Campo, CampoContrasena, leerCampos, MarcoCuenta, useEnvio } from '../componentes/Formulario.tsx';
import { obtenerServicios } from '../datos/repositorio.ts';
import { useSesion } from '../estado/sesion.tsx';

export function Recuperar() {
  const [enviado, setEnviado] = useState(false);
  const { enviando, error, enviar } = useEnvio();

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const campo = leerCampos(e);
    void enviar(async () => (await obtenerServicios()).cuentas.pedirRestablecer(campo('correo'))).then(
      (bien) => bien && setEnviado(true),
    );
  }

  return (
    <MarcoCuenta titulo="Recuperar contraseña">
      {enviado ? (
        <MensajeExito>Si el correo tiene una cuenta, te enviamos un enlace para crear una nueva contraseña.</MensajeExito>
      ) : (
        <form onSubmit={alEnviar} className="flex flex-col gap-4">
          <p>Escribe tu correo y te enviaremos un enlace.</p>
          <Campo etiqueta="Correo" name="correo" type="email" required autoComplete="email" maxLength={254} />
          {error && <MensajeError>{error}</MensajeError>}
          <button type="submit" className="boton boton-primario boton-grande" disabled={enviando}>
            {enviando ? 'Enviando…' : 'Enviar enlace'}
          </button>
        </form>
      )}
      <Link to="/ingresar" className="enlace inline-flex min-h-11 items-center self-start">
        Volver a Ingresar
      </Link>
    </MarcoCuenta>
  );
}

/** Se llega desde el enlace del correo, que ya inicia la sesión. */
export function Restablecer() {
  const { estado, perfil } = useSesion();
  const [listo, setListo] = useState(false);
  const { enviando, error, enviar } = useEnvio();

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const campo = leerCampos(e);
    void enviar(async () => (await obtenerServicios()).cuentas.cambiarContrasena(campo('contrasena'))).then(
      (bien) => bien && setListo(true),
    );
  }

  return (
    <MarcoCuenta titulo="Nueva contraseña">
      {listo ? (
        <>
          <MensajeExito>Tu contraseña quedó actualizada.</MensajeExito>
          <Link to="/cuenta" className="boton boton-primario self-start">
            Ir a Mi cuenta
          </Link>
        </>
      ) : estado === 'cargando' ? (
        <Cargando texto="Verificando el enlace" tarjetas={false} />
      ) : !perfil ? (
        <>
          <p>El enlace no es válido o ya venció. Pide uno nuevo.</p>
          <Link to="/recuperar" className="boton boton-primario self-start">
            Pedir otro enlace
          </Link>
        </>
      ) : (
        <form onSubmit={alEnviar} className="flex flex-col gap-4">
          <CampoContrasena etiqueta="Nueva contraseña" nueva />
          {error && <MensajeError>{error}</MensajeError>}
          <button type="submit" className="boton boton-primario boton-grande" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar contraseña'}
          </button>
        </form>
      )}
    </MarcoCuenta>
  );
}
