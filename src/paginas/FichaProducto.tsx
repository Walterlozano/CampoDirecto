import { BadgeCheck, ChevronRight, CircleCheck, CircleX, MapPin, Truck } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Cantidad } from '../componentes/Cantidad.tsx';
import { CarruselProductos } from '../componentes/CarruselProductos.tsx';
import { Cargando, Fallo } from '../componentes/Estados.tsx';
import { ImagenProducto } from '../componentes/ImagenProducto.tsx';
import { Isotipo } from '../componentes/Logo.tsx';
import { horarios } from '../componentes/VerificadorCobertura.tsx';
import { useProductos } from '../datos/consultas.ts';
import { limitar } from '../dominio/carrito.ts';
import { formatoCantidad, formatoPrecio } from '../dominio/formato.ts';
import { puedeComprar } from '../dominio/menu.ts';
import { ETIQUETA_CATEGORIA, ETIQUETA_CULTIVO, type Producto } from '../dominio/tipos.ts';
import { useCarrito } from '../estado/carrito.tsx';
import { useMunicipio } from '../estado/municipio.tsx';
import { useSesion } from '../estado/sesion.tsx';
import { NoEncontrada } from './NoEncontrada.tsx';

export function FichaProducto() {
  const { slug } = useParams();
  const productos = useProductos();
  if (productos.isPending) return <Cargando texto="Cargando producto" />;
  if (productos.isError) return <Fallo alReintentar={() => void productos.refetch()} />;
  const producto = productos.data.find((p) => p.slug === slug);
  if (!producto) return <NoEncontrada que="este producto" />;

  const otros = productos.data.filter((p) => p.id !== producto.id && p.disponible >= 1);
  const deLaFinca = otros.filter((p) => p.finca.id === producto.finca.id);
  const parecidos = otros.filter((p) => p.categoria === producto.categoria && p.finca.id !== producto.finca.id);
  const relacionados = [...deLaFinca, ...parecidos].slice(0, 4);

  return (
    <div className="flex flex-col gap-10 md:gap-16">
      <Ficha key={producto.id} producto={producto} />
      {relacionados.length > 0 && <CarruselProductos titulo="Completa tu canasta" productos={relacionados} />}
    </div>
  );
}

function Entrega() {
  const { resultado } = useMunicipio();
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-trazo-debil bg-relleno px-4 py-3">
      <Truck aria-hidden="true" className="size-5 shrink-0 text-marca" />
      <div>
        {resultado?.tipo === 'cubierto' && (
          <>
            <p className="font-medium">
              Entregamos en {resultado.zona.nombre} · Envío {formatoPrecio(resultado.entrega.costoEnvio)}
            </p>
            <p className="text-apoyo text-debil">Horarios: {horarios(resultado.entrega)}</p>
          </>
        )}
        {resultado?.tipo === 'sin-cobertura' && (
          <p className="font-medium">Todavía no entregamos en {resultado.zona.nombre}.</p>
        )}
        <Link to="/ayuda/entregas" className="enlace inline-flex min-h-11 items-center">
          {resultado && resultado.tipo !== 'desconocido'
            ? 'Cambiar municipio'
            : '¿Llega a tu zona? Ver cobertura de entregas'}
        </Link>
      </div>
    </div>
  );
}

function Ficha({ producto }: { producto: Producto }) {
  const { lineas, agregar } = useCarrito();
  const { rol } = useSesion();
  const [elegida, setElegida] = useState(1);
  const hay = producto.disponible >= 1;
  const cantidad = Math.max(1, limitar(elegida, producto.disponible));
  const enCarrito = lineas.find((l) => l.productoId === producto.id)?.cantidad ?? 0;

  return (
    <div>
      <title>{`${producto.nombre} | CampoDirecto`}</title>
      <nav aria-label="Ruta" className="mb-5 hidden md:block">
        <ol className="flex items-center gap-1 text-apoyo text-debil">
          <li>
            <Link to="/productos" className="enlace inline-flex min-h-11 items-center">
              Productos
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <ChevronRight aria-hidden="true" className="size-4" />
            <Link to={`/productos?categoria=${producto.categoria}`} className="enlace inline-flex min-h-11 items-center">
              {ETIQUETA_CATEGORIA[producto.categoria]}
            </Link>
          </li>
          <li className="flex items-center gap-1" aria-current="page">
            <ChevronRight aria-hidden="true" className="size-4" />
            {producto.nombre}
          </li>
        </ol>
      </nav>

      <div className="grid items-start gap-6 md:grid-cols-2 lg:gap-12">
        <ImagenProducto
          producto={producto}
          alt={`Foto de ${producto.nombre.toLowerCase()}`}
          className="aspect-4/3 rounded-3xl md:sticky md:top-36 md:aspect-square"
        />

        <div className="flex flex-col gap-5">
          <div className="flex flex-col items-start gap-3">
            <span className="insignia bg-ambar-claro text-ambar-oscuro">{ETIQUETA_CULTIVO[producto.tipoCultivo]}</span>
            <h1 className="text-h2 font-semibold">{producto.nombre}</h1>
            <p className="font-titulo text-h3 font-bold">
              {formatoPrecio(producto.precio)}
              <span className="font-cuerpo text-cuerpo font-normal text-debil"> / {producto.unidad}</span>
            </p>
            <p className="flex items-center gap-2 font-medium">
              {hay ? (
                <>
                  <CircleCheck aria-hidden="true" className="size-5 text-marca" />
                  {formatoCantidad(producto.disponible, producto.unidad)} disponibles
                </>
              ) : (
                <>
                  <CircleX aria-hidden="true" className="size-5 text-debil" />
                  Agotado por ahora
                </>
              )}
            </p>
          </div>

          <p>{producto.descripcion}</p>

          {puedeComprar(rol) && hay && (
            <div className="flex gap-3 border-t border-trazo-debil bg-fondo max-md:fixed max-md:inset-x-0 max-md:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-md:z-10 max-md:flex-wrap max-md:px-4 max-md:py-3 max-md:amplio:static max-md:amplio:px-0 md:flex-col md:pt-5">
              <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span className="font-medium">
                  Cantidad
                  {enCarrito > 0 && (
                    <span className="block text-apoyo font-normal text-debil">
                      Ya llevas {formatoCantidad(enCarrito, producto.unidad)}
                    </span>
                  )}
                </span>
                <Cantidad producto={producto} valor={cantidad} alCambiar={setElegida} />
              </div>
              <button
                type="button"
                className="boton boton-primario boton-grande w-full"
                onClick={() => agregar(producto, cantidad)}
              >
                Agregar al carrito · {formatoPrecio(producto.precio * cantidad)}
              </button>
            </div>
          )}

          <Entrega />

          <div className="flex items-center gap-4 rounded-2xl border border-trazo-debil p-4">
            <Isotipo className="size-12 shrink-0" />
            <div>
              <p className="text-apoyo text-debil">Cultivado por</p>
              <Link to={`/productores/${producto.finca.slug}`} className="enlace">
                {producto.finca.nombre}
              </Link>
              <p className="flex items-center gap-1 text-apoyo text-debil">
                <MapPin aria-hidden="true" className="size-4 shrink-0" />
                {producto.finca.municipio.nombre}, Valle del Cauca
              </p>
              <p className="flex items-center gap-1 text-apoyo text-profundo">
                <BadgeCheck aria-hidden="true" className="size-4 shrink-0" />
                Productor validado
              </p>
            </div>
          </div>

          {producto.certificaciones.length > 0 && (
            <div>
              <h2 className="text-cuerpo font-medium">Certificaciones</h2>
              <ul className="list-disc pl-5">
                {producto.certificaciones.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
