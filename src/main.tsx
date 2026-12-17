import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { Toaster } from 'sonner'
import './index.css'
import { router } from './routes'

// La fila de deshacer ocupa el hueco reservado sobre la zona del pulgar del Modo Objetivo:
// margen inferior (16 px o la zona segura) + «Al carro» 68 + 12 + «Saltar/No hay» 56 + 8 de aire.
const TOAST_OFFSET = { bottom: 'calc(max(16px, env(safe-area-inset-bottom, 0px)) + 144px)' }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Toaster
      position="bottom-center"
      containerAriaLabel="Avisos"
      visibleToasts={1}
      offset={TOAST_OFFSET}
      mobileOffset={{ ...TOAST_OFFSET, left: '16px', right: '16px' }}
    />
  </StrictMode>,
)
