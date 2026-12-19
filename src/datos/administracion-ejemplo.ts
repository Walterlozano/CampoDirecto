/** Administración de demostración: mismas reglas que public.fincas_por_revisar y public.revisar_finca. */
import { calcularMetricas, ordenarFincas, type ServicioAdministracion } from '../dominio/administracion.ts';
import { ErrorCuenta, type Perfil } from '../dominio/cuentas.ts';
import type { Pedido } from '../dominio/pedidos.ts';
import type { SesionDemo } from './cuentas-ejemplo.ts';
import { FINCAS, PRODUCTOS } from './ejemplo.ts';
import { repositorioEjemplo } from './repositorio-ejemplo.ts';

export function crearAdministracionEjemplo(
  sesion: () => SesionDemo | null,
  propietario: (fincaId: string) => Pick<Perfil, 'nombre' | 'telefono'> | null,
  datos: {
    roles(): { compradores: number; productores: number };
    pedidos(): { compradorId: string; pedido: Pedido }[];
    hoy?: () => Date;
  },
): ServicioAdministracion {
  const exigirAdministrador = () => {
    if (sesion()?.perfil.rol !== 'administrador') throw new ErrorCuenta('Solo un administrador puede revisar fincas.');
  };

  return {
    async fincas() {
      exigirAdministrador();
      return ordenarFincas(
        FINCAS.map((f) => {
          const quien = propietario(f.id);
          return {
            id: f.id,
            nombre: f.nombre,
            municipio: { ...f.municipio },
            estado: f.estado,
            creadoEn: null,
            productor: quien?.nombre ?? null,
            telefono: quien?.telefono ?? '',
            productos: PRODUCTOS.filter((p) => p.finca.id === f.id).length,
          };
        }),
      );
    },
    async metricas() {
      exigirAdministrador();
      return calcularMetricas({
        roles: datos.roles(),
        pedidos: datos.pedidos().map(({ compradorId, pedido: p }) => ({
          compradorId,
          estado: p.estado,
          subtotal: p.subtotal,
          creadoEn: p.creadoEn,
        })),
        // Publicados de fincas validadas: lo mismo que ve el público.
        productos: await repositorioEjemplo.productos(),
        hoy: (datos.hoy ?? (() => new Date()))(),
      });
    },
    async revisarFinca(id, estado) {
      exigirAdministrador();
      if (estado !== 'validada' && estado !== 'rechazada')
        throw new ErrorCuenta('Elige si la finca queda validada o rechazada.');
      const finca = FINCAS.find((f) => f.id === id);
      if (!finca) throw new ErrorCuenta('No encontramos esa finca.');
      finca.estado = estado;
    },
  };
}
