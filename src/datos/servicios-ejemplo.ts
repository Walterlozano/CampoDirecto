import { crearCuentasEjemplo } from './cuentas-ejemplo.ts';
import { crearPedidosEjemplo } from './pedidos-ejemplo.ts';
import { repositorioEjemplo } from './repositorio-ejemplo.ts';
import type { Servicios } from './repositorio.ts';

export function crearServicios(): Servicios {
  const cuentas = crearCuentasEjemplo();
  return { repositorio: repositorioEjemplo, cuentas, pedidos: crearPedidosEjemplo(() => cuentas.sesion()) };
}
