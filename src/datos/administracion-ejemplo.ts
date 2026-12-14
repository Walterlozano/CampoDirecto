/** Administración de demostración: mismas reglas que public.fincas_por_revisar y public.revisar_finca. */
import { ordenarFincas, type ServicioAdministracion } from '../dominio/administracion.ts';
import { ErrorCuenta, type Perfil } from '../dominio/cuentas.ts';
import type { SesionDemo } from './cuentas-ejemplo.ts';
import { FINCAS, PRODUCTOS } from './ejemplo.ts';

export function crearAdministracionEjemplo(
  sesion: () => SesionDemo | null,
  propietario: (fincaId: string) => Pick<Perfil, 'nombre' | 'telefono'> | null,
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
