export const CATEGORIAS = ['verduras', 'frutas', 'tuberculos'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const TIPOS_CULTIVO = ['organico', 'agroecologico', 'tradicional'] as const;
export type TipoCultivo = (typeof TIPOS_CULTIVO)[number];

export const ETIQUETA_CATEGORIA: Record<Categoria, string> = {
  verduras: 'Verduras',
  frutas: 'Frutas',
  tuberculos: 'Tubérculos',
};

export const ETIQUETA_CULTIVO: Record<TipoCultivo, string> = {
  organico: 'Cultivo orgánico',
  agroecologico: 'Cultivo agroecológico',
  tradicional: 'Cultivo tradicional',
};

export interface Municipio {
  id: string;
  nombre: string;
}

export interface Finca {
  id: string;
  slug: string;
  nombre: string;
  historia: string;
  metodoCultivo: string;
  municipio: Municipio;
}

export interface Producto {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  categoria: Categoria;
  tipoCultivo: TipoCultivo;
  /** Pesos colombianos por unidad. */
  precio: number;
  unidad: string;
  disponible: number;
  certificaciones: string[];
  imagenUrl: string | null;
  finca: Pick<Finca, 'id' | 'slug' | 'nombre' | 'municipio'>;
}

/** Municipio del directorio; `entrega` es null cuando no hay cobertura. */
export interface Zona extends Municipio {
  entrega: { costoEnvio: number; ventanas: { inicio: string; fin: string }[] } | null;
}

export const ROLES = ['visitante', 'comprador', 'productor', 'administrador'] as const;
export type Rol = (typeof ROLES)[number];
