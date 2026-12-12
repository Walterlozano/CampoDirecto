import { Link } from 'react-router';
import { Vacio } from '../componentes/Estados.tsx';

export function Proximamente({
  titulo,
  texto,
  enlace,
}: {
  titulo: string;
  texto: string;
  enlace?: { a: string; texto: string };
}) {
  return (
    <div className="flex flex-col gap-4">
      <title>{`${titulo} | CampoDirecto`}</title>
      <h1 className="text-h3 font-bold md:text-h1">{titulo}</h1>
      <Vacio titulo="Muy pronto">
        <p>{texto}</p>
        {enlace && (
          <Link to={enlace.a} className="boton boton-primario">
            {enlace.texto}
          </Link>
        )}
      </Vacio>
    </div>
  );
}
