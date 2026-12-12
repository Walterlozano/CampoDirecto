import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './estilos.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App.tsx';
import { ProveedorAccesibilidad } from './estado/accesibilidad.tsx';
import { ProveedorCarrito } from './estado/carrito.tsx';
import { ProveedorMunicipio } from './estado/municipio.tsx';
import { ProveedorSesion } from './estado/sesion.tsx';

const consultas = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } });

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Falta #root');

createRoot(raiz).render(
  <StrictMode>
    <QueryClientProvider client={consultas}>
      <ProveedorSesion>
        <ProveedorMunicipio>
          <ProveedorCarrito>
            <ProveedorAccesibilidad>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </ProveedorAccesibilidad>
          </ProveedorCarrito>
        </ProveedorMunicipio>
      </ProveedorSesion>
    </QueryClientProvider>
  </StrictMode>,
);
