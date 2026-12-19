import { crearAdministracionEjemplo } from './administracion-ejemplo.ts';
import { crearCuentasEjemplo } from './cuentas-ejemplo.ts';
import { crearFincaEjemplo } from './finca-ejemplo.ts';
import { crearPedidosEjemplo } from './pedidos-ejemplo.ts';
import { repositorioEjemplo } from './repositorio-ejemplo.ts';
import type { Servicios } from './repositorio.ts';

export function crearServicios(): Servicios {
  const cuentas = crearCuentasEjemplo();
  const pedidos = crearPedidosEjemplo(() => cuentas.sesion());
  const finca = crearFincaEjemplo(() => cuentas.sesion(), () => pedidos.todos());
  const administracion = crearAdministracionEjemplo(
    () => cuentas.sesion(),
    (id) => cuentas.propietario(id),
    { roles: () => cuentas.roles(), pedidos: () => pedidos.conComprador() },
  );
  return { repositorio: repositorioEjemplo, cuentas, pedidos, finca, administracion };
}
