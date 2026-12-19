/**
 * Cuentas de demostración para cuando no hay Supabase. Todo vive en la memoria de la pestaña y se borra al
 * recargar: no se guarda ninguna contraseña ni dato personal.
 */
import {
  ErrorCuenta,
  type Direccion,
  type MiFinca,
  type Perfil,
  type ServicioCuentas,
} from '../dominio/cuentas.ts';
import { FINCAS, ZONAS } from './ejemplo.ts';

interface Cuenta {
  perfil: Perfil;
  contrasena: string;
  direcciones: Direccion[];
  /** La finca de ejemplo que atiende el productor (en FINCAS); null para compradores y administradores. */
  fincaId: string | null;
}

const municipio = (id: string) => {
  const zona = ZONAS.find((z) => z.id === id);
  if (!zona) throw new ErrorCuenta('Elige un municipio de la lista.');
  return { id: zona.id, nombre: zona.nombre };
};

export const CONTRASENA_DEMO = 'campo-demo';
export const CUENTAS_DEMO = [
  { rol: 'comprador', correo: 'comprador@ejemplo.com', nombre: 'Comprador de ejemplo' },
  { rol: 'productor', correo: 'productor@ejemplo.com', nombre: 'Productor de ejemplo' },
  { rol: 'administrador', correo: 'admin@ejemplo.com', nombre: 'Administrador de ejemplo' },
] as const;

/** La sesión de demostración, para que los pedidos de ejemplo sepan quién compra y a dónde. */
export interface SesionDemo {
  perfil: Perfil;
  direcciones: Direccion[];
  /** La finca de ejemplo que atiende el productor; null si no tiene. Puede estar aún pendiente. */
  fincaId: string | null;
}

// Global y no por instancia: las fincas de ejemplo (FINCAS) son compartidas y sus ids no se pueden repetir.
let fincasNuevas = 0;

const slug = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function crearCuentasEjemplo(): ServicioCuentas & {
  sesion(): SesionDemo | null;
  /** Quién atiende cada finca de ejemplo: lo usa la administración de ejemplo. */
  propietario(fincaId: string): Pick<Perfil, 'nombre' | 'telefono'> | null;
  /** Cuántas cuentas hay de cada rol: lo usan las métricas de la administración de ejemplo. */
  roles(): { compradores: number; productores: number };
} {
  const cuentas = new Map<string, Cuenta>();
  const oyentes = new Set<(perfil: Perfil | null) => void>();
  let actual: Cuenta | null = null;
  let serie = 0;
  const nuevoId = () => `demo-${++serie}`;

  for (const { rol, correo, nombre } of CUENTAS_DEMO)
    cuentas.set(correo, {
      perfil: { id: nuevoId(), correo, nombre, telefono: '', rol },
      contrasena: CONTRASENA_DEMO,
      direcciones:
        rol === 'comprador'
          ? [{ id: nuevoId(), direccion: 'Carrera 1 # 2-3 (ejemplo)', indicaciones: '', municipio: municipio('tulua') }]
          : [],
      fincaId: rol === 'productor' ? (FINCAS.find((f) => f.slug === 'finca-la-esperanza')?.id ?? null) : null,
    });

  const avisar = () => oyentes.forEach((f) => f(actual ? { ...actual.perfil } : null));
  const exigir = () => {
    if (!actual) throw new ErrorCuenta('Ingresa para continuar.');
    return actual;
  };
  const llave = (correo: string) => correo.trim().toLowerCase();

  return {
    observar(alCambiar) {
      oyentes.add(alCambiar);
      alCambiar(actual ? { ...actual.perfil } : null);
      return () => oyentes.delete(alCambiar);
    },
    async registrar(datos) {
      const correo = llave(datos.correo);
      if (cuentas.has(correo)) throw new ErrorCuenta('Ya existe una cuenta con ese correo. Intenta ingresar.');
      let fincaId: string | null = null;
      if (datos.rol === 'productor') {
        // Igual que public.crear_perfil: la finca nueva siempre empieza pendiente y aún no vende.
        const nombre = datos.finca.trim();
        if (nombre.length < 3 || nombre.length > 80)
          throw new ErrorCuenta('El nombre de la finca debe tener entre 3 y 80 caracteres');
        fincaId = `finca-demo-${++fincasNuevas}`;
        FINCAS.push({
          id: fincaId,
          slug: [slug(nombre), fincaId].filter(Boolean).join('-'),
          nombre,
          municipio: municipio(datos.municipioId),
          estado: 'pendiente',
          historia: '',
          metodoCultivo: '',
        });
      }
      const cuenta: Cuenta = {
        perfil: { id: nuevoId(), correo, nombre: datos.nombre, telefono: '', rol: datos.rol },
        contrasena: datos.contrasena,
        direcciones: [],
        fincaId,
      };
      cuentas.set(correo, cuenta);
      actual = cuenta;
      avisar();
      return 'sesion';
    },
    async ingresar(correo, contrasena) {
      const cuenta = cuentas.get(llave(correo));
      if (!cuenta || cuenta.contrasena !== contrasena) throw new ErrorCuenta('El correo o la contraseña no coinciden.');
      actual = cuenta;
      avisar();
    },
    async salir() {
      actual = null;
      avisar();
    },
    async pedirRestablecer() {
      throw new ErrorCuenta('El modo de ejemplo no envía correos. Conecten Supabase para probarlo.');
    },
    async cambiarContrasena(nueva) {
      exigir().contrasena = nueva;
    },
    async guardarPerfil(datos) {
      Object.assign(exigir().perfil, datos);
      avisar();
    },
    direcciones: async () => [...exigir().direcciones],
    async agregarDireccion({ direccion, indicaciones, municipioId }) {
      exigir().direcciones.push({ id: nuevoId(), direccion, indicaciones, municipio: municipio(municipioId) });
    },
    async quitarDireccion(id) {
      const cuenta = exigir();
      cuenta.direcciones = cuenta.direcciones.filter((d) => d.id !== id);
    },
    async miFinca(): Promise<MiFinca | null> {
      const finca = FINCAS.find((f) => f.id === exigir().fincaId);
      return finca ? { nombre: finca.nombre, municipio: { ...finca.municipio }, estado: finca.estado } : null;
    },
    roles() {
      const todas = [...cuentas.values()];
      return {
        compradores: todas.filter((c) => c.perfil.rol === 'comprador').length,
        productores: todas.filter((c) => c.perfil.rol === 'productor').length,
      };
    },
    propietario(fincaId) {
      for (const c of cuentas.values())
        if (c.fincaId === fincaId) return { nombre: c.perfil.nombre, telefono: c.perfil.telefono };
      return null;
    },
    sesion: () =>
      actual ? { perfil: { ...actual.perfil }, direcciones: [...actual.direcciones], fincaId: actual.fincaId } : null,
  };
}
