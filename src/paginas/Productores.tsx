import { ArrowRight, BadgeCheck, Leaf, MapPin } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Fallo, Vacio } from '../componentes/Estados.tsx';
import { ImagenProducto } from '../componentes/ImagenProducto.tsx';
import { Isotipo } from '../componentes/Logo.tsx';
import { useFincas, useProductos } from '../datos/consultas.ts';
import { ETIQUETA_CULTIVO, type Finca, type Producto, type TipoCultivo } from '../dominio/tipos.ts';

/** undefined: aún cargan. null: no se pudieron cargar (la tarjeta se muestra igual, sin fotos). */
type ProductosDeFinca = Producto[] | null | undefined;

const FOTOS_MAXIMAS = 4;
// Clases completas para que Tailwind las encuentre.
const COLUMNAS = ['', 'grid-cols-1', 'grid-cols-2', 'grid-cols-3', 'grid-cols-4'];

const enLista = new Intl.ListFormat('es', { type: 'conjunction' });
const cultivoCorto = (t: TipoCultivo) => {
  const texto = ETIQUETA_CULTIVO[t].replace('Cultivo ', '');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/** Lo que cultiva la finca, en fotos. Es decorativo: el texto equivalente va en sr-only. */
function Mosaico({ productos }: { productos: ProductosDeFinca }) {
  if (productos === undefined) return <div aria-hidden="true" className="h-36 animate-pulse bg-relleno" />;
  if (productos === null || productos.length === 0)
    return (
      <div aria-hidden="true" className="flex h-36 items-center justify-center bg-relleno">
        <Isotipo className="size-14 opacity-90" />
      </div>
    );
  const fotos = productos.slice(0, FOTOS_MAXIMAS);
  const resto = productos.length - fotos.length;
  return (
    <div className="relative">
      <div aria-hidden="true" className={`grid h-36 gap-0.5 bg-fondo ${COLUMNAS[fotos.length]}`}>
        {fotos.map((p) => (
          // Foto entera, sin recortes; su fondo blanco toma el color suave de la categoría.
          <ImagenProducto
            key={p.id}
            producto={p}
            className="size-full [&_img]:object-contain [&_img]:p-2 [&_img]:mix-blend-multiply"
          />
        ))}
      </div>
      {resto > 0 && (
        <span aria-hidden="true" className="insignia absolute right-2 bottom-2 bg-fondo text-fuerte shadow-suave">
          +{resto}
        </span>
      )}
      <p className="sr-only">Cultiva {enLista.format(productos.map((p) => p.nombre.toLowerCase()))}.</p>
    </div>
  );
}

function TarjetaFinca({ finca, productos }: { finca: Finca; productos: ProductosDeFinca }) {
  const cultivos = [...new Set(productos?.map((p) => p.tipoCultivo))];
  return (
    <li className="group tarjeta relative flex flex-col overflow-hidden transition-shadow hover:shadow-alta">
      <Mosaico productos={productos} />
      <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-h4 font-medium">
            {/* El ::after hace clicable toda la tarjeta. */}
            <Link
              to={`/productores/${finca.slug}`}
              className="underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-['']"
            >
              {finca.nombre}
            </Link>
          </h2>
          <p className="flex items-center gap-1 text-apoyo text-debil">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {finca.municipio.nombre}, Valle del Cauca
          </p>
        </div>
        {cultivos.length > 0 && (
          <ul aria-label="Tipo de cultivo" className="flex flex-wrap gap-2">
            {cultivos.map((c) => (
              <li key={c} className="insignia bg-verde-claro text-profundo">
                <Leaf aria-hidden="true" className="size-3.5 shrink-0" />
                {cultivoCorto(c)}
              </li>
            ))}
          </ul>
        )}
        <p className="line-clamp-3">{finca.historia}</p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-trazo-debil pt-4 text-apoyo">
          {productos === undefined ? (
            <span aria-hidden="true" className="h-4 w-24 animate-pulse rounded-full bg-relleno" />
          ) : (
            <span className="text-debil">
              {productos === null
                ? ''
                : productos.length === 0
                  ? 'Sin productos por ahora'
                  : productos.length === 1
                    ? '1 producto'
                    : `${productos.length} productos`}
            </span>
          )}
          {/* El enlace es el nombre; esto solo lo señala a la vista. */}
          <span aria-hidden="true" className="flex items-center gap-1 font-titulo font-medium text-marca group-hover:text-profundo">
            Ver finca
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </li>
  );
}

function CargandoFincas() {
  return (
    <div role="status" className="grid gap-4 md:grid-cols-2 md:gap-6">
      <span className="sr-only">Cargando productores</span>
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="tarjeta animate-pulse overflow-hidden">
          <div className="h-36 bg-relleno" />
          <div className="flex flex-col gap-3 p-5 md:p-6">
            <div className="h-5 w-1/2 rounded-full bg-verde-claro" />
            <div className="h-4 w-1/3 rounded-full bg-relleno" />
            <div className="h-4 w-full rounded-full bg-relleno" />
            <div className="h-4 w-4/5 rounded-full bg-relleno" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Productores() {
  const fincas = useFincas();
  const productos = useProductos();

  const porFinca = useMemo(() => {
    const mapa = new Map<string, Producto[]>();
    for (const p of productos.data ?? []) mapa.set(p.finca.id, [...(mapa.get(p.finca.id) ?? []), p]);
    return mapa;
  }, [productos.data]);
  const deFinca = (id: string): ProductosDeFinca =>
    productos.data ? (porFinca.get(id) ?? []) : productos.isError ? null : undefined;

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <title>Productores | CampoDirecto</title>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-h3 font-bold md:text-h1">Productores</h1>
          <p className="mt-2 text-debil">
            Conoce las fincas y asociaciones del Valle del Cauca que cultivan lo que compras.
          </p>
        </div>
        <p className="flex items-center gap-2 self-start rounded-full bg-verde-claro px-4 py-2 text-apoyo font-medium text-profundo md:self-auto">
          <BadgeCheck aria-hidden="true" className="size-5 shrink-0" />
          Todas las fincas están validadas por CampoDirecto
        </p>
      </div>

      {fincas.isPending && <CargandoFincas />}
      {fincas.isError && <Fallo alReintentar={() => void fincas.refetch()} />}
      {fincas.data?.length === 0 && <Vacio titulo="Aún no hay productores publicados." />}
      {fincas.data && fincas.data.length > 0 && (
        <ul className="grid animate-entrar gap-4 md:grid-cols-2 md:gap-6">
          {fincas.data.map((f) => (
            <TarjetaFinca key={f.id} finca={f} productos={deFinca(f.id)} />
          ))}
        </ul>
      )}
    </div>
  );
}
