import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import type { Perfil } from '../dominio/cuentas.ts';
import { useSesion } from '../estado/sesion.tsx';
import { Cargando, Fallo, Vacio } from './Estados.tsx';

/**
 * Muestra el contenido solo a los roles indicados. La seguridad real está en RLS.
 * Sin sesión lleva a ingresar, salvo que la página dé su propia pantalla de invitado.
 */
export function Acceso({
  roles,
  children,
  invitado,
}: {
  roles: Perfil['rol'][];
  children: (perfil: Perfil) => ReactNode;
  invitado?: ReactNode;
}) {
  const { estado, perfil, reintentar } = useSesion();
  const { pathname } = useLocation();

  if (estado === 'cargando') return <Cargando texto="Cargando tu cuenta" tarjetas={false} />;
  if (estado === 'error') return <Fallo alReintentar={reintentar} />;
  if (!perfil && invitado) return invitado;
  if (!perfil) return <Navigate to={`/ingresar?volver=${encodeURIComponent(pathname)}`} replace />;
  if (!roles.includes(perfil.rol))
    return (
      <>
        <title>Sin acceso | CampoDirecto</title>
        <h1 className="sr-only">Sin acceso</h1>
        <Vacio titulo="Esta sección no está disponible para tu tipo de cuenta.">
          <Link to="/" className="boton boton-primario">
            Ir a Productos
          </Link>
        </Vacio>
      </>
    );
  return children(perfil);
}
