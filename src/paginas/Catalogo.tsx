import { SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Cargando, Fallo, Vacio } from '../componentes/Estados.tsx';
import { ListaProductos } from '../componentes/TarjetaProducto.tsx';
import { useProductos } from '../datos/consultas.ts';
import { filtrarProductos, leerFiltros, leerOrden, ORDENES, ordenarProductos } from '../dominio/filtros.ts';
import { formatoPrecio } from '../dominio/formato.ts';
import { CATEGORIAS, ETIQUETA_CATEGORIA, ETIQUETA_CULTIVO, TIPOS_CULTIVO, type Producto } from '../dominio/tipos.ts';

function municipiosDe(productos: Producto[]) {
  const unicos = new Map(productos.map((p) => [p.finca.municipio.id, p.finca.municipio.nombre]));
  return [...unicos].sort((a, b) => a[1].localeCompare(b[1], 'es'));
}

export function Catalogo() {
  const productos = useProductos();
  const [params, setParams] = useSearchParams();
  const [abierto, setAbierto] = useState(false);
  const filtros = leerFiltros(params);
  const orden = leerOrden(params);
  const municipios = municipiosDe(productos.data ?? []);

  const conFiltro = (nombre: string, valor: string) => {
    const nuevos = new URLSearchParams(params);
    if (valor) nuevos.set(nombre, valor);
    else nuevos.delete(nombre);
    return nuevos;
  };
  const poner = (nombre: string, valor: string) => setParams(conFiltro(nombre, valor), { replace: true });

  const activos: [string, string][] = [];
  if (filtros.q) activos.push(['q', `“${filtros.q}”`]);
  if (filtros.municipio)
    activos.push(['municipio', municipios.find(([id]) => id === filtros.municipio)?.[1] ?? filtros.municipio]);
  if (filtros.cultivo) activos.push(['cultivo', ETIQUETA_CULTIVO[filtros.cultivo]]);
  if (filtros.precioMax !== null) activos.push(['precioMax', `Hasta ${formatoPrecio(filtros.precioMax)}`]);

  const encontrados = productos.data && ordenarProductos(filtrarProductos(productos.data, filtros), orden);

  return (
    <div className="flex flex-col gap-5">
      <title>Catálogo de productos | CampoDirecto</title>
      <div>
        <h1 className="text-h3 font-bold md:text-h1">
          {filtros.categoria ? ETIQUETA_CATEGORIA[filtros.categoria] : 'Productos'}
        </h1>
        <p className="text-debil">Directo de las fincas del Valle del Cauca.</p>
      </div>

      <nav aria-label="Categorías" className="-mx-4 overflow-x-auto px-4 py-1 md:mx-0 md:px-0">
        <ul className="flex gap-2">
          {([null, ...CATEGORIAS] as const).map((c) => (
            <li key={c ?? 'todo'}>
              <Link
                to={{ search: conFiltro('categoria', c ?? '').toString() }}
                aria-current={filtros.categoria === c ? 'true' : undefined}
                className="chip"
              >
                {c ? ETIQUETA_CATEGORIA[c] : 'Todo'}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid items-start gap-5 md:grid-cols-[15rem_1fr] lg:gap-8">
        <div>
          <button
            type="button"
            className="boton boton-contorno w-full md:hidden"
            aria-expanded={abierto}
            aria-controls="filtros"
            onClick={() => setAbierto(!abierto)}
          >
            <SlidersHorizontal aria-hidden="true" className="size-5" />
            Filtrar y ordenar
          </button>
          <div
            id="filtros"
            className={`flex-col gap-4 rounded-2xl border border-trazo-debil bg-relleno p-4 max-md:mt-3 md:flex ${abierto ? 'flex' : 'hidden'}`}
          >
            <h2 className="text-cuerpo font-medium max-md:sr-only">Filtrar y ordenar</h2>
            <label className="flex flex-col gap-1 text-apoyo font-medium">
              Ordenar por
              <select className="campo font-normal" value={orden} onChange={(e) => poner('orden', e.target.value)}>
                {Object.entries(ORDENES).map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-apoyo font-medium">
              Municipio de origen
              <select
                className="campo font-normal"
                value={filtros.municipio ?? ''}
                onChange={(e) => poner('municipio', e.target.value)}
              >
                <option value="">Todos</option>
                {municipios.map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-apoyo font-medium">
              Tipo de cultivo
              <select
                className="campo font-normal"
                value={filtros.cultivo ?? ''}
                onChange={(e) => poner('cultivo', e.target.value)}
              >
                <option value="">Todos</option>
                {TIPOS_CULTIVO.map((t) => (
                  <option key={t} value={t}>
                    {ETIQUETA_CULTIVO[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-apoyo font-medium">
              Precio máximo (pesos)
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="100"
                placeholder="Sin límite"
                className="campo font-normal"
                value={params.get('precioMax') ?? ''}
                onChange={(e) => poner('precioMax', e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <p role="status" className="mr-2 text-debil">
              {encontrados && `${encontrados.length} ${encontrados.length === 1 ? 'producto' : 'productos'}`}
            </p>
            {activos.map(([nombre, texto]) => (
              <button
                key={nombre}
                type="button"
                className="chip border-marca bg-verde-claro text-profundo"
                aria-label={`Quitar filtro: ${texto}`}
                onClick={() => poner(nombre, '')}
              >
                {texto}
                <X aria-hidden="true" className="size-4" />
              </button>
            ))}
            {activos.length > 1 && (
              <Link to="/productos" className="enlace inline-flex min-h-11 items-center px-2">
                Quitar todo
              </Link>
            )}
          </div>

          <h2 className="sr-only">Resultados</h2>
          {productos.isPending && <Cargando texto="Cargando productos" />}
          {productos.isError && <Fallo alReintentar={() => void productos.refetch()} />}
          {encontrados &&
            (encontrados.length > 0 ? (
              <ListaProductos productos={encontrados} columnas={3} />
            ) : (
              <Vacio titulo="No encontramos productos con esa búsqueda.">
                <p>Prueba con otra palabra o quita algún filtro.</p>
                <Link to="/productos" className="boton boton-contorno">
                  Ver todos los productos
                </Link>
              </Vacio>
            ))}
        </div>
      </div>
    </div>
  );
}
