import { Link } from 'react-router';

export function NoEncontrada({ que = 'esta página' }: { que?: string }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <title>No encontrado | CampoDirecto</title>
      <h1 className="text-h3 font-bold">No encontramos {que}</h1>
      <p>Puede que el enlace haya cambiado o que ya no esté publicado.</p>
      <Link to="/" className="boton boton-primario">
        Ir a Productos
      </Link>
    </div>
  );
}
