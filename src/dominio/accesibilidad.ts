export const TAMANOS = ['normal', 'grande', 'muy-grande'] as const;
export type Tamano = (typeof TAMANOS)[number];

export const ETIQUETA_TAMANO: Record<Tamano, string> = {
  normal: 'Normal',
  grande: 'Grande (125 %)',
  'muy-grande': 'Muy grande (150 %)',
};

export interface Preferencias {
  texto: Tamano;
  contraste: boolean;
  espaciado: boolean;
  enlaces: boolean;
  movimiento: boolean;
}

export const AJUSTES = [
  { clave: 'contraste', nombre: 'Alto contraste', ayuda: 'Textos y bordes más oscuros.' },
  { clave: 'espaciado', nombre: 'Más espacio en el texto', ayuda: 'Separa letras, palabras y renglones.' },
  { clave: 'enlaces', nombre: 'Resaltar enlaces', ayuda: 'Subraya todos los enlaces.' },
  { clave: 'movimiento', nombre: 'Reducir movimiento', ayuda: 'Quita animaciones y desplazamientos suaves.' },
] as const satisfies { clave: Exclude<keyof Preferencias, 'texto'>; nombre: string; ayuda: string }[];

/** Lo que pide el sistema operativo: es el punto de partida hasta que la persona elija otra cosa. */
export type Sistema = Pick<Preferencias, 'contraste' | 'movimiento'>;

export const iniciales = (sistema: Sistema): Preferencias => ({
  texto: 'normal',
  espaciado: false,
  enlaces: false,
  ...sistema,
});

export function leerPreferencias(guardado: string | null, sistema: Sistema): Preferencias {
  const base = iniciales(sistema);
  let datos: unknown;
  try {
    datos = JSON.parse(guardado ?? 'null');
  } catch {
    return base;
  }
  if (typeof datos !== 'object' || datos === null) return base;
  const d = datos as Partial<Record<keyof Preferencias, unknown>>;
  const si = (clave: Exclude<keyof Preferencias, 'texto'>) => {
    const v = d[clave];
    return typeof v === 'boolean' ? v : base[clave];
  };
  return {
    texto: TAMANOS.find((t) => t === d.texto) ?? base.texto,
    contraste: si('contraste'),
    espaciado: si('espaciado'),
    enlaces: si('enlaces'),
    movimiento: si('movimiento'),
  };
}
