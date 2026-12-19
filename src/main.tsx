import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './estilos.css';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App.tsx';
import { ErrorInesperado } from './componentes/ErrorInesperado.tsx';
import { ProveedorAccesibilidad } from './estado/accesibilidad.tsx';
import { ProveedorAvisos } from './estado/avisos.tsx';
import { ProveedorCarrito } from './estado/carrito.tsx';
import { ProveedorIdioma } from './estado/idioma.tsx';
import { ProveedorMunicipio } from './estado/municipio.tsx';
import { ProveedorSesion } from './estado/sesion.tsx';
import { describirError, nombreConsulta, registrar } from './observabilidad/registro.ts';

const consultas = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
  // Cada consulta que falla (tras su reintento) queda en el registro con su nombre, sin el id del usuario.
  queryCache: new QueryCache({
    onError: (error, consulta) =>
      registrar('error', 'consulta_fallida', { consulta: nombreConsulta(consulta.queryKey), error: describirError(error) }),
  }),
});

// Errores que nadie atrapó: también al registro, para no perderlos.
addEventListener('error', (e) => registrar('error', 'error_no_controlado', { error: describirError(e.error ?? e.message) }));
addEventListener('unhandledrejection', (e) =>
  registrar('error', 'promesa_rechazada', { error: describirError(e.reason) }),
);
registrar('info', 'app_iniciada', { ruta: location.pathname });

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Falta #root');

createRoot(raiz).render(
  <StrictMode>
    <ErrorInesperado>
      <ProveedorIdioma>
        <QueryClientProvider client={consultas}>
          <ProveedorSesion>
            <ProveedorAvisos>
              <ProveedorMunicipio>
                <ProveedorCarrito>
                  <ProveedorAccesibilidad>
                    <BrowserRouter>
                      <App />
                    </BrowserRouter>
                  </ProveedorAccesibilidad>
                </ProveedorCarrito>
              </ProveedorMunicipio>
            </ProveedorAvisos>
          </ProveedorSesion>
        </QueryClientProvider>
      </ProveedorIdioma>
    </ErrorInesperado>
  </StrictMode>,
);
