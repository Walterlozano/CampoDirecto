import { CircleCheck, MapPin } from 'lucide-react';
import { useParams } from 'react-router';
import { Cargando, Fallo, Vacio } from '../componentes/Estados.tsx';
import { ListaProductos } from '../componentes/TarjetaProducto.tsx';
import { useFincas, useProductos } from '../datos/consultas.ts';
import { NoEncontrada } from './NoEncontrada.tsx';

export function PerfilProductor() {
  const { slug } = useParams();
  const fincas = useFincas();
  const productos = useProductos();

  if (fincas.isPending) return <Cargando texto="Cargando productor" />;
  if (fincas.isError) return <Fallo alReintentar={() => void fincas.refetch()} />;
  const finca = fincas.data.find((f) => f.slug === slug);
  if (!finca) return <NoEncontrada que="este productor" />;
  const suyos = productos.data?.filter((p) => p.finca.id === finca.id);

  return (
    <div className="flex flex-col gap-8">
      <title>{`${finca.nombre} | CampoDirecto`}</title>
      <div className="rounded-3xl bg-marca p-6 md:p-10 text-fondo">
        <h1 className="text-h3 font-bold md:text-h1">{finca.nombre}</h1>
        <p className="mt-2 flex items-center gap-2">
          <MapPin aria-hidden="true" className="size-5" />
          {finca.municipio.nombre}, Valle del Cauca
        </p>
        <p className="mt-1 flex items-center gap-2">
          <CircleCheck aria-hidden="true" className="size-5" />
          Productor validado
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="text-h4 font-medium">Su historia</h2>
          <p className="mt-1">{finca.historia}</p>
        </section>
        <section>
          <h2 className="text-h4 font-medium">Cómo cultiva</h2>
          <p className="mt-1">{finca.metodoCultivo}</p>
        </section>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-h4 font-medium">Sus productos</h2>
        {productos.isPending && <Cargando texto="Cargando productos" />}
        {productos.isError && <Fallo alReintentar={() => void productos.refetch()} />}
        {suyos && (suyos.length > 0 ? <ListaProductos productos={suyos} /> : <Vacio titulo="Sin productos por ahora." />)}
      </section>
    </div>
  );
}
