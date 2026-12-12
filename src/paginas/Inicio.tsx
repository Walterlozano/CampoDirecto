import { ArrowRight, BadgeCheck, MapPin, PackageCheck, ShoppingBasket, Tag, Truck } from 'lucide-react';
import { Link } from 'react-router';
import { CarruselProductos } from '../componentes/CarruselProductos.tsx';
import { Cargando, Fallo, Vacio } from '../componentes/Estados.tsx';
import { DibujoCategoria } from '../componentes/ilustraciones.tsx';
import { ImagenProducto } from '../componentes/ImagenProducto.tsx';
import { Isotipo } from '../componentes/Logo.tsx';
import { MapaMunicipios } from '../componentes/MapaMunicipios.tsx';
import { Portada } from '../componentes/Portada.tsx';
import { useFincas, useProductos, useZonas } from '../datos/consultas.ts';
import { CATEGORIAS, ETIQUETA_CATEGORIA, type Categoria } from '../dominio/tipos.ts';
import { useSesion } from '../estado/sesion.tsx';

const FONDO: Record<Categoria, string> = {
  verduras: 'bg-verde-claro',
  frutas: 'bg-ambar-claro',
  tuberculos: 'bg-tierra-claro',
};

const PASOS = [
  { Icono: ShoppingBasket, titulo: 'Elige tu cosecha', texto: 'Compara precio, finca de origen y cantidad disponible.' },
  { Icono: Truck, titulo: 'Escoge cuándo llega', texto: 'Confirma tu dirección y el horario de entrega de tu zona.' },
  { Icono: PackageCheck, titulo: 'Sigue tu pedido', texto: 'Mira cada estado, desde la finca hasta tu puerta.' },
];

export function Inicio() {
  const productos = useProductos();
  const fincas = useFincas();
  const zonas = useZonas();
  const { perfil } = useSesion();
  const frescos = productos.data?.filter((p) => p.disponible >= 1).slice(0, 8);
  const cubiertas = zonas.data?.filter((z) => z.entrega).length;

  const razones = [
    { Icono: Tag, titulo: 'Precio del productor', texto: 'Sin intermediarios que lo suban.' },
    { Icono: MapPin, titulo: 'Origen a la vista', texto: 'Sabes de qué finca viene.' },
    { Icono: BadgeCheck, titulo: 'Productores validados', texto: 'Revisamos cada solicitud.' },
    {
      Icono: Truck,
      titulo: 'Entrega en tu zona',
      texto: cubiertas ? `Llegamos a ${cubiertas} municipios.` : 'Consulta tu municipio.',
    },
  ];

  return (
    <>
      <title>CampoDirecto | Productos frescos del Valle del Cauca</title>

      <Portada />

      <section aria-label="Por qué comprar en CampoDirecto" className="contenedor relative -mt-14 md:-mt-16">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-3xl bg-fondo p-5 shadow-alta max-sm:amplio:grid-cols-1 md:p-7 lg:grid-cols-4">
          {razones.map(({ Icono, titulo, texto }) => (
            <li key={titulo} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-verde-claro text-profundo">
                <Icono aria-hidden="true" className="size-5" />
              </span>
              <span>
                <span className="block font-titulo font-medium">{titulo}</span>
                <span className="block text-apoyo text-debil">{texto}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="contenedor flex flex-col gap-12 pt-10 md:gap-20 md:pt-16">
        <section aria-labelledby="categorias" className="flex flex-col gap-5">
          <h2 id="categorias" className="titulo-seccion">
            Compra por categoría
          </h2>
          <ul className="grid gap-3 sm:grid-cols-3 md:gap-5 sm:max-lg:amplio:grid-cols-1">
            {CATEGORIAS.map((c) => {
              const lista = productos.data?.filter((p) => p.categoria === c);
              const foto = lista?.find((p) => p.imagenUrl)?.imagenUrl;
              return (
                <li key={c}>
                  <Link
                    to={`/productos?categoria=${c}`}
                    className={`group relative flex h-full min-h-36 items-center justify-between gap-2 overflow-hidden rounded-3xl p-5 transition-shadow hover:shadow-alta sm:flex-col sm:items-start md:p-7 ${FONDO[c]}`}
                  >
                    <span>
                      <span className="block font-titulo text-h4 font-semibold md:text-h3">{ETIQUETA_CATEGORIA[c]}</span>
                      <span className="block text-apoyo text-debil">
                        {lista ? `${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}` : ' '}
                      </span>
                    </span>
                    {foto ? (
                      <img
                        src={foto}
                        alt=""
                        className="w-36 max-w-[50%] mix-blend-multiply transition-transform duration-300 group-hover:scale-105 sm:w-full sm:max-w-full"
                      />
                    ) : (
                      <DibujoCategoria categoria={c} className="w-36 max-w-[50%] sm:w-full sm:max-w-full" />
                    )}
                    <span className="absolute top-5 right-5 hidden size-11 place-items-center rounded-full bg-fondo text-marca sm:grid md:top-7 md:right-7">
                      <ArrowRight aria-hidden="true" className="size-5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-labelledby="pasos"
          className="grid overflow-hidden rounded-3xl bg-relleno lg:grid-cols-2 lg:items-stretch"
        >
          <img
            src="/hero.png"
            alt=""
            loading="lazy"
            className="h-56 w-full object-cover sm:h-72 lg:order-last lg:h-full lg:max-h-128"
          />
          <div className="flex flex-col justify-center gap-6 p-6 md:p-10 lg:p-12">
            <h2 id="pasos" className="titulo-seccion">
              Comprar es así de fácil
            </h2>
            <ol className="flex flex-col gap-5">
              {PASOS.map(({ Icono, titulo, texto }, i) => (
                <li key={titulo} className="flex gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-marca text-fondo">
                    <Icono aria-hidden="true" className="size-6" />
                  </span>
                  <div>
                    <h3 className="text-h4 font-medium">
                      {i + 1}. {titulo}
                    </h3>
                    <p className="text-debil">{texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div>
          {!frescos?.length && <h2 className="titulo-seccion mb-5">Frescos de hoy</h2>}
          {productos.isPending && <Cargando texto="Cargando productos" />}
          {productos.isError && <Fallo alReintentar={() => void productos.refetch()} />}
          {frescos &&
            (frescos.length > 0 ? (
              <CarruselProductos titulo="Frescos de hoy" productos={frescos} verTodo="/productos" />
            ) : (
              <Vacio titulo="Hoy no hay productos disponibles.">
                <p>Vuelve pronto: los productores actualizan su cosecha con frecuencia.</p>
              </Vacio>
            ))}
        </div>

        {fincas.data && fincas.data.length > 0 && (
          <section aria-labelledby="productores" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-x-4">
              <h2 id="productores" className="titulo-seccion">
                Conoce a quien cultiva
              </h2>
              <Link to="/productores" className="enlace inline-flex min-h-11 shrink-0 items-center">
                Ver todos
              </Link>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-4">
              {fincas.data.slice(0, 4).map((f) => (
                <li key={f.id} className="tarjeta relative flex flex-col gap-2 p-5 transition-shadow hover:shadow-alta">
                  <div className="flex h-[64px] items-center -space-x-3">
                    {productos.data
                      ?.filter((p) => p.finca.id === f.id && p.imagenUrl)
                      .slice(0, 3)
                      .map((p) => (
                        <ImagenProducto
                          key={p.id}
                          producto={p}
                          className="size-[64px] shrink-0 rounded-full border border-trazo-fuerte"
                        />
                      )) ?? <Isotipo className="size-12" />}
                  </div>
                  <h3 className="mt-1 text-cuerpo font-medium">
                    <Link
                      to={`/productores/${f.slug}`}
                      className="underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline"
                    >
                      {f.nombre}
                    </Link>
                  </h3>
                  <p className="flex items-center gap-1 text-apoyo text-debil">
                    <MapPin aria-hidden="true" className="size-4 shrink-0" />
                    {f.municipio.nombre}
                  </p>
                  <p className="line-clamp-3 text-apoyo">{f.historia}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {zonas.data && fincas.data && <MapaMunicipios zonas={zonas.data} fincas={fincas.data} />}

        {!perfil && (
          <section
            aria-labelledby="vender"
            className="sobre-verde flex flex-col items-start gap-5 rounded-3xl bg-marca p-6 text-fondo md:flex-row md:items-center md:justify-between md:p-12"
          >
            <div className="max-w-xl">
              <h2 id="vender" className="titulo-seccion">
                ¿Cultivas en el Valle del Cauca?
              </h2>
              <p className="mt-2">Publica tu cosecha, pon tu precio y vende directo a familias, restaurantes y tiendas.</p>
            </div>
            <Link to="/registro?rol=productor" className="boton boton-claro boton-grande shrink-0">
              Quiero vender
            </Link>
          </section>
        )}
      </div>
    </>
  );
}
