import { Route, Routes } from 'react-router';
import { Acceso } from './componentes/Acceso.tsx';
import { Disposicion } from './componentes/Disposicion.tsx';
import { Accesibilidad } from './paginas/Accesibilidad.tsx';
import { Administracion } from './paginas/Administracion.tsx';
import { Ayuda } from './paginas/Ayuda.tsx';
import { Carrito } from './paginas/Carrito.tsx';
import { Catalogo } from './paginas/Catalogo.tsx';
import { Recuperar, Restablecer } from './paginas/Contrasena.tsx';
import { Cuenta } from './paginas/Cuenta.tsx';
import { Documentacion } from './paginas/Documentacion.tsx';
import { Entregas } from './paginas/Entregas.tsx';
import { Estado } from './paginas/Estado.tsx';
import { FichaProducto } from './paginas/FichaProducto.tsx';
import { Finalizar } from './paginas/Finalizar.tsx';
import { Ingresar } from './paginas/Ingresar.tsx';
import { Inicio } from './paginas/Inicio.tsx';
import { MiFinca } from './paginas/MiFinca.tsx';
import { NoEncontrada } from './paginas/NoEncontrada.tsx';
import { Pedidos, PedidosSinSesion } from './paginas/Pedidos.tsx';
import { PerfilProductor } from './paginas/PerfilProductor.tsx';
import { Productores } from './paginas/Productores.tsx';
import { Registro } from './paginas/Registro.tsx';

export function App() {
  return (
    <Routes>
      <Route element={<Disposicion />}>
        <Route index element={<Inicio />} />
        <Route path="productos" element={<Catalogo />} />
        <Route path="productos/:slug" element={<FichaProducto />} />
        <Route path="productores" element={<Productores />} />
        <Route path="productores/:slug" element={<PerfilProductor />} />
        <Route path="carrito" element={<Carrito />} />
        <Route
          path="carrito/finalizar"
          element={<Acceso roles={['comprador']}>{(p) => <Finalizar perfil={p} />}</Acceso>}
        />
        <Route
          path="pedidos"
          element={
            <Acceso roles={['comprador']} invitado={<PedidosSinSesion />}>
              {(p) => <Pedidos perfil={p} />}
            </Acceso>
          }
        />
        <Route path="mi-finca" element={<Acceso roles={['productor']}>{(p) => <MiFinca perfil={p} />}</Acceso>} />
        <Route
          path="administracion"
          element={
            <Acceso roles={['administrador']}>
              {(p) => <Administracion perfil={p} />}
            </Acceso>
          }
        />
        <Route
          path="cuenta"
          element={
            <Acceso roles={['comprador', 'productor', 'administrador']}>{(p) => <Cuenta perfil={p} />}</Acceso>
          }
        />
        <Route path="ingresar" element={<Ingresar />} />
        <Route path="registro" element={<Registro />} />
        <Route path="recuperar" element={<Recuperar />} />
        <Route path="restablecer" element={<Restablecer />} />
        <Route path="ayuda" element={<Ayuda />} />
        <Route path="ayuda/entregas" element={<Entregas />} />
        <Route path="accesibilidad" element={<Accesibilidad />} />
        <Route path="estado" element={<Estado />} />
        <Route path="documentacion" element={<Documentacion />} />
        <Route path="*" element={<NoEncontrada />} />
      </Route>
    </Routes>
  );
}
